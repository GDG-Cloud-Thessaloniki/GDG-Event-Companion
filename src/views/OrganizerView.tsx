import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Activity,
  ActivityType,
  DemoTimeConfig,
  EventData,
  getEventActivities,
} from '../types/event';
import { generateFaviconDataUrl } from '../hooks/useDynamicFavicon';
import { StageSpinner } from '../components/StageSpinner';
import { loadPoolState, PoolState } from '../utils/spinnerPool';
import { BrandingTab } from '../components/organizer/BrandingTab';
import { RoomsTab } from '../components/organizer/RoomsTab';
import { SessionsTab } from '../components/organizer/SessionsTab';
import { ActivitiesTab, QrEncodingMode } from '../components/organizer/ActivitiesTab';

interface OrganizerViewProps {
  event: EventData;
  hasPreviewDraft: boolean;
  demoTime: DemoTimeConfig;
  onChangeDemoTime: (config: DemoTimeConfig) => void;
  onExitOrganizer: () => void;
  onPreviewLive: (draft: EventData) => void;
  onClearPreview: () => void;
}

type OrganizerTab = 'branding' | 'rooms' | 'sessions' | 'activities' | 'spinner' | 'raw';

interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateEventSchema(raw: string): {
  data: EventData | null;
  validation: ValidationResult;
} {
  try {
    const parsed = JSON.parse(raw) as Partial<EventData>;
    const errors: string[] = [];

    if (!parsed.eventId || typeof parsed.eventId !== 'string') {
      errors.push('Missing "eventId" string.');
    }
    if (!parsed.eventName || typeof parsed.eventName !== 'string') {
      errors.push('Missing "eventName" string.');
    }
    if (!parsed.chapterName || typeof parsed.chapterName !== 'string') {
      errors.push('Missing "chapterName" string.');
    }
    if (!parsed.date || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.date)) {
      errors.push('"date" must be formatted as YYYY-MM-DD.');
    }
    if (!Array.isArray(parsed.rooms) || parsed.rooms.length < 1 || parsed.rooms.length > 3) {
      errors.push('"rooms" must be an array of 1 to 3 rooms.');
    }
    if (!Array.isArray(parsed.sessions)) {
      errors.push('"sessions" must be an array.');
    } else if (Array.isArray(parsed.rooms)) {
      const roomIds = new Set(parsed.rooms.map((r) => r.id));
      parsed.sessions.forEach((s, idx) => {
        if (!s.id || !s.title) errors.push(`Session #${idx + 1} missing id or title.`);
        if (!roomIds.has(s.roomId)) {
          errors.push(`Session "${s.title || idx}" references unknown roomId "${s.roomId}".`);
        }
      });
    }
    if (!Array.isArray(parsed.activities) && !Array.isArray(parsed.raffles)) {
      errors.push('"activities" (or legacy "raffles") must be an array.');
    }

    return {
      data: errors.length === 0 ? (parsed as EventData) : null,
      validation: { valid: errors.length === 0, errors },
    };
  } catch (err) {
    return {
      data: null,
      validation: {
        valid: false,
        errors: [err instanceof Error ? err.message : 'Invalid JSON syntax'],
      },
    };
  }
}

export function OrganizerView({
  event,
  hasPreviewDraft,
  demoTime,
  onChangeDemoTime,
  onExitOrganizer,
  onPreviewLive,
  onClearPreview,
}: OrganizerViewProps) {
  const [activeTab, setActiveTab] = useState<OrganizerTab>('branding');
  const [draft, setDraft] = useState<EventData>(() => structuredClone(event));
  const [rawJson, setRawJson] = useState<string>(() => JSON.stringify(event, null, 2));
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string>('');
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    event.sessions[0]?.id ?? ''
  );
  const [activityQrMap, setActivityQrMap] = useState<Record<string, string>>({});
  const activities = useMemo(() => getEventActivities(draft), [draft]);
  const [poolRefreshTick, setPoolRefreshTick] = useState(0);
  const [qrMode, setQrMode] = useState<QrEncodingMode>('app-link');
  const [appBaseUrl, setAppBaseUrl] = useState<string>(() =>
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, '')
      : ''
  );

  const activityPools = useMemo(() => {
    const map: Record<string, PoolState> = {};
    for (const act of activities) {
      map[act.id] = loadPoolState(draft.eventId, act.id);
    }
    return map;
  }, [activities, draft.eventId, poolRefreshTick]);

  const applyDraft = (updater: (prev: EventData) => EventData) => {
    setDraft((prev) => {
      const next = updater(prev);
      setRawJson(JSON.stringify(next, null, 2));
      return next;
    });
  };

  const validation = useMemo(() => validateEventSchema(rawJson).validation, [rawJson]);

  useEffect(() => {
    if (!draft.logoUrl) {
      setFaviconPreview('');
      return;
    }
    generateFaviconDataUrl(draft.logoUrl)
      .then((url) => setFaviconPreview(url))
      .catch(() => setFaviconPreview(''));
  }, [draft.logoUrl]);

  useEffect(() => {
    let cancelled = false;
    const cleanBase = appBaseUrl.replace(/\/+$/, '');
    Promise.all(
      activities.map(async (act) => {
        if (!act.code.trim()) return [act.id, ''] as const;
        const appLink = `${cleanBase}/#/engage?code=${encodeURIComponent(act.code.trim())}`;
        const qrPayload =
          qrMode === 'direct-form' && act.formUrl?.trim()
            ? act.formUrl.trim()
            : appLink;
        try {
          const url = await QRCode.toDataURL(qrPayload, {
            width: 280,
            margin: 2,
            color: { dark: '#1E1E1E', light: '#FFFFFF' },
          });
          return [act.id, url] as const;
        } catch {
          return [act.id, ''] as const;
        }
      })
    ).then((entries) => {
      if (!cancelled) {
        setActivityQrMap(Object.fromEntries(entries));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activities, qrMode, appBaseUrl]);

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const { data, validation: res } = validateEventSchema(text);
      if (!res.valid || !data) {
        setImportError(`Import failed: ${res.errors.join(' ')}`);
        return;
      }
      setDraft(data);
      setRawJson(JSON.stringify(data, null, 2));
      setSelectedSessionId(data.sessions[0]?.id ?? '');
      setImportSuccess(`Loaded "${file.name}" (${data.sessions.length} sessions).`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const result = reader.result;
        applyDraft((d) => ({ ...d, logoUrl: result }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadJson = () => {
    const formatted = JSON.stringify(draft, null, 2);
    const blob = new Blob([formatted], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'event.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRawJsonChange = (text: string) => {
    setRawJson(text);
    const { data } = validateEventSchema(text);
    if (data) {
      setDraft(data);
    }
  };

  const handleExportActivitiesJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      eventId: draft.eventId,
      chapterName: draft.chapterName,
      eventName: `${draft.eventName} ${draft.eventYear}`,
      activities: activities.map((act) => ({
        id: act.id,
        type: act.type === 'quiz' ? 'quiz' : 'raffle',
        code: act.code,
        title: act.title,
        sponsor: act.sponsor,
        prize: act.prize,
        formUrl: act.formUrl ?? '',
        status: act.status ?? 'active',
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draft.eventId}-activities.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLoadExampleActivities = async () => {
    setImportError(null);
    setImportSuccess(null);
    try {
      const res = await fetch('./data/activities.example.json', { cache: 'no-cache' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const parsed = (await res.json()) as { activities?: Activity[] };
      if (!Array.isArray(parsed.activities)) {
        throw new Error('Invalid activities.example.json format');
      }
      applyDraft((d) => ({
        ...d,
        activities: parsed.activities,
        raffles: undefined,
      }));
      setImportSuccess(
        `Loaded ${parsed.activities.length} standardized example activities.`
      );
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Failed to load activities.example.json'
      );
    }
  };

  const handleImportActivitiesJson = (e: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const parsed = JSON.parse(text) as unknown;

        let rawList: unknown[] | null = null;
        if (Array.isArray(parsed)) {
          rawList = parsed;
        } else if (parsed && typeof parsed === 'object') {
          const obj = parsed as { activities?: unknown; raffles?: unknown };
          if (Array.isArray(obj.activities)) {
            rawList = obj.activities;
          } else if (Array.isArray(obj.raffles)) {
            rawList = obj.raffles;
          }
        }

        if (!rawList) {
          setImportError(
            'File must be a *-activities.json backup, a full event.json, or an activities array.'
          );
          return;
        }

        const normalized: Activity[] = rawList.map((item, idx) => {
          const rec = (item && typeof item === 'object' ? item : {}) as Partial<Activity>;
          const type: ActivityType = rec.type === 'quiz' ? 'quiz' : 'raffle';
          return {
            id: rec.id || `act-${Date.now()}-${idx}`,
            type,
            code: rec.code || `DF26-ACT-${idx + 1}`,
            title: rec.title || `Activity #${idx + 1}`,
            sponsor: rec.sponsor || draft.chapterName,
            prize: rec.prize || 'Swag & Prize Draw',
            formUrl: rec.formUrl || '',
            drawTime: rec.drawTime,
            status: rec.status === 'completed' ? 'completed' : 'active',
          };
        });

        applyDraft((d) => ({ ...d, activities: normalized, raffles: undefined }));
        setImportSuccess(
          `Imported ${normalized.length} tagged activities from "${file.name}".`
        );
      } catch {
        setImportError('Invalid JSON syntax in activities file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-gutter-lg">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none no-print">
        <div className="flex items-center justify-between gap-gutter-md flex-wrap">
          <div className="flex items-center gap-gutter-md flex-wrap">
            <button
              type="button"
              onClick={onExitOrganizer}
              className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-track-main dark:hover:bg-dark-track-main font-label text-label-sm"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>Exit Organizer Mode</span>
            </button>

            <div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                // UNLISTED ORGANIZER WORKSPACE
              </span>
              <h1 className="font-headline text-headline-lg-mobile">Event JSON Studio</h1>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm flex-wrap">
            <label className="cursor-pointer inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-sm">
              <span className="material-symbols-outlined text-[18px]">upload_file</span>
              <span>Import event.json</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>

            <button
              type="button"
              disabled={!validation.valid}
              onClick={() => onPreviewLive(draft)}
              className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main disabled:opacity-40 font-label text-label-sm"
            >
              <span className="material-symbols-outlined text-[18px]">visibility</span>
              <span>Preview Live in App</span>
            </button>

            <button
              type="button"
              disabled={!validation.valid}
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-gutter-xs px-gutter-xl py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary disabled:opacity-40 shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Download event.json</span>
            </button>
          </div>
        </div>

        {hasPreviewDraft && (
          <div className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-xs rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break font-label text-label-sm">
            <span>Session preview draft is currently active in the app.</span>
            <button
              type="button"
              onClick={onClearPreview}
              className="underline font-mono text-mono-sm"
            >
              Reset to public event.json
            </button>
          </div>
        )}

        {importError && (
          <div className="rounded-lg border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle p-gutter-md font-mono text-mono-sm">
            {importError}
          </div>
        )}

        {importSuccess && (
          <div className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop p-gutter-md font-mono text-mono-sm">
            {importSuccess}
          </div>
        )}

        {!validation.valid && (
          <ul className="rounded-lg border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle p-gutter-md font-mono text-mono-sm list-disc pl-6">
            {validation.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        )}

        {/* Simulate Event Time Bar */}
        <div className="flex items-center justify-between gap-gutter-sm flex-wrap px-gutter-md py-gutter-sm rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container">
          <div className="flex items-center gap-gutter-sm flex-wrap">
            <span className="font-mono text-mono-sm">Simulate Event Time:</span>
            <button
              type="button"
              onClick={() => onChangeDemoTime({ ...demoTime, enabled: !demoTime.enabled })}
              aria-pressed={demoTime.enabled}
              className={`px-gutter-md py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-sm ${
                demoTime.enabled
                  ? 'bg-google-blue text-white border-google-blue'
                  : 'bg-light-surface dark:bg-dark-surface'
              }`}
            >
              {demoTime.enabled ? `ON (${demoTime.time})` : 'OFF'}
            </button>
            {demoTime.enabled && (
              <>
                <input
                  type="time"
                  aria-label="Simulated event time"
                  value={demoTime.time}
                  onChange={(e) => onChangeDemoTime({ enabled: true, time: e.target.value })}
                  className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-sm py-0.5 font-mono text-mono-sm"
                />
                {['10:45', '11:30', '14:15', '18:10'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChangeDemoTime({ enabled: true, time: preset })}
                    className="px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface font-mono text-mono-sm hover:bg-light-track-main dark:hover:bg-dark-track-main"
                  >
                    {preset}
                  </button>
                ))}
              </>
            )}
          </div>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Preview LIVE NOW &amp; progress bars before event day
          </span>
        </div>

        {/* Editor Tabs */}
        <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pt-gutter-xs">
          {(
            [
              { id: 'branding', label: 'Event & Branding' },
              { id: 'rooms', label: `Rooms (${draft.rooms.length})` },
              { id: 'sessions', label: `Sessions & Speakers (${draft.sessions.length})` },
              { id: 'activities', label: `Quizzes & Raffles (${activities.length})` },
              { id: 'spinner', label: 'Stage Spinner' },
              { id: 'raw', label: 'Raw JSON' },
            ] as { id: OrganizerTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline whitespace-nowrap font-label text-label-sm transition-colors duration-state-change ${
                activeTab === tab.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'branding' && (
        <BrandingTab
          draft={draft}
          faviconPreview={faviconPreview}
          applyDraft={applyDraft}
          onLogoUpload={handleLogoUpload}
        />
      )}

      {activeTab === 'rooms' && <RoomsTab draft={draft} applyDraft={applyDraft} />}

      {activeTab === 'sessions' && (
        <SessionsTab
          draft={draft}
          selectedSessionId={selectedSessionId}
          onSelectSessionId={setSelectedSessionId}
          applyDraft={applyDraft}
        />
      )}

      {activeTab === 'activities' && (
        <ActivitiesTab
          draft={draft}
          activities={activities}
          activityQrMap={activityQrMap}
          activityPools={activityPools}
          qrMode={qrMode}
          appBaseUrl={appBaseUrl}
          onChangeQrMode={setQrMode}
          onChangeAppBaseUrl={setAppBaseUrl}
          applyDraft={applyDraft}
          onRefreshPools={() => setPoolRefreshTick((t) => t + 1)}
          onExportActivitiesJson={handleExportActivitiesJson}
          onImportActivitiesJson={handleImportActivitiesJson}
          onLoadExampleActivities={handleLoadExampleActivities}
        />
      )}

      {activeTab === 'spinner' && (
        <StageSpinner eventId={draft.eventId} activities={activities} />
      )}

      {activeTab === 'raw' && (
        <section className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-sm no-print">
          <h2 className="font-headline text-title-md">Raw event.json</h2>
          <textarea
            aria-label="Raw event.json editor"
            value={rawJson}
            onChange={(e) => handleRawJsonChange(e.target.value)}
            rows={20}
            spellCheck={false}
            className="w-full rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container p-gutter-md font-mono text-mono-sm focus:outline-none focus:ring-2 focus:ring-google-blue"
          />
        </section>
      )}
    </div>
  );
}

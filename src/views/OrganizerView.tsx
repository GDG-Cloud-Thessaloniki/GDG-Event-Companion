import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Activity,
  ActivityType,
  DemoTimeConfig,
  EventData,
  getEventActivities,
  Room,
  RoomColorToken,
  Session,
  SessionType,
  Speaker,
  ThemePreset,
} from '../types/event';
import { generateFaviconDataUrl } from '../hooks/useDynamicFavicon';
import { StageSpinner } from '../components/StageSpinner';
import {
  EMPTY_POOL,
  exportWinnersCsv,
  importCsvTextToPool,
  loadPoolState,
  PoolState,
  savePoolState,
} from '../utils/spinnerPool';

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
  const activityPools = useMemo(() => {
    const map: Record<string, PoolState> = {};
    for (const act of activities) {
      map[act.id] = loadPoolState(draft.eventId, act.id);
    }
    return map;
  }, [activities, draft.eventId, poolRefreshTick]);

  // Keep rawJson synced when visual tabs update draft
  const applyDraft = (updater: (prev: EventData) => EventData) => {
    setDraft((prev) => {
      const next = updater(prev);
      setRawJson(JSON.stringify(next, null, 2));
      return next;
    });
  };

  const validation = useMemo(() => validateEventSchema(rawJson).validation, [rawJson]);

  // Favicon preview for Event & Branding tab
  useEffect(() => {
    if (!draft.logoUrl) {
      setFaviconPreview('');
      return;
    }
    generateFaviconDataUrl(draft.logoUrl)
      .then((url) => setFaviconPreview(url))
      .catch(() => setFaviconPreview(''));
  }, [draft.logoUrl]);

  // Generate QR codes for all activities in the Printable QR Sheet
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      activities.map(async (act) => {
        if (!act.code.trim()) return [act.id, ''] as const;
        try {
          const url = await QRCode.toDataURL(act.code.trim(), {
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
  }, [activities]);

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

  const handleAddRoom = () => {
    if (draft.rooms.length >= 3) return;
    const idx = draft.rooms.length + 1;
    const newRoom: Room = {
      id: `room-${idx}`,
      name: `Track ${idx}`,
      shortCode: `HALL ${idx}`,
      colorToken: idx === 2 ? 'workshop' : 'break',
    };
    applyDraft((d) => ({ ...d, rooms: [...d.rooms, newRoom] }));
  };

  const handleRemoveRoom = (roomId: string) => {
    if (draft.rooms.length <= 1) return;
    const fallbackRoomId = draft.rooms.find((r) => r.id !== roomId)?.id ?? draft.rooms[0].id;
    applyDraft((d) => ({
      ...d,
      rooms: d.rooms.filter((r) => r.id !== roomId),
      sessions: d.sessions.map((s) =>
        s.roomId === roomId ? { ...s, roomId: fallbackRoomId } : s
      ),
    }));
  };

  const handleAddSession = () => {
    const newId = `s-${Date.now().toString().slice(-5)}`;
    const newSession: Session = {
      id: newId,
      roomId: draft.rooms[0]?.id ?? 'main',
      startTime: '15:00',
      endTime: '15:45',
      durationMinutes: 45,
      title: 'New Session Title',
      type: 'talk',
      speakers: [
        {
          name: 'Speaker Name',
          role: 'Software Engineer',
          company: draft.chapterName,
          avatarUrl: '',
          bio: 'Speaker biography.',
          socials: {},
        },
      ],
      abstract: 'Session description and key takeaways.',
      tags: ['GDG'],
    };
    applyDraft((d) => ({ ...d, sessions: [...d.sessions, newSession] }));
    setSelectedSessionId(newId);
  };

  const handleMoveSession = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.sessions.length) return;
    applyDraft((d) => {
      const copy = [...d.sessions];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...d, sessions: copy };
    });
  };

  const handleDeleteSession = (sessionId: string) => {
    applyDraft((d) => {
      const next = d.sessions.filter((s) => s.id !== sessionId);
      if (selectedSessionId === sessionId) {
        setSelectedSessionId(next[0]?.id ?? '');
      }
      return { ...d, sessions: next };
    });
  };

  const handleAddActivity = () => {
    const idx = activities.length + 1;
    const newActivity: Activity = {
      id: `act-${Date.now().toString().slice(-4)}`,
      code: `DF26-ACT-${idx}`,
      type: 'raffle',
      title: `Sponsor Activity #${idx}`,
      sponsor: 'Community Sponsor',
      prize: 'DevFest Swag Pack',
      formUrl: 'https://docs.google.com/forms/d/e/.../viewform',
      status: 'active',
    };
    applyDraft((d) => ({
      ...d,
      activities: [...getEventActivities(d), newActivity],
      raffles: undefined,
    }));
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

  const activeSession = draft.sessions.find((s) => s.id === selectedSessionId);
  const activeSessionIndex = draft.sessions.findIndex((s) => s.id === selectedSessionId);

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
              <h1 className="font-headline text-headline-lg-mobile">
                Event JSON Studio
              </h1>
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
              className={`px-gutter-md py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-sm ${demoTime.enabled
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
              className={`px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline whitespace-nowrap font-label text-label-sm transition-colors duration-state-change ${activeTab === tab.id
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container dark:bg-dark-surface-container'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Event & Branding */}
      {activeTab === 'branding' && (
        <section className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-lg no-print">
          <h2 className="font-headline text-title-md">Event Metadata &amp; Branding</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Event ID (localStorage namespace)</span>
              <input
                type="text"
                value={draft.eventId}
                onChange={(e) => applyDraft((d) => ({ ...d, eventId: e.target.value }))}
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Chapter Name</span>
              <input
                type="text"
                value={draft.chapterName}
                onChange={(e) => applyDraft((d) => ({ ...d, chapterName: e.target.value }))}
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Event Name</span>
              <input
                type="text"
                value={draft.eventName}
                onChange={(e) => applyDraft((d) => ({ ...d, eventName: e.target.value }))}
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Event Year</span>
              <input
                type="text"
                value={draft.eventYear}
                onChange={(e) => applyDraft((d) => ({ ...d, eventYear: e.target.value }))}
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Location (Venue Name)</span>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => applyDraft((d) => ({ ...d, location: e.target.value }))}
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Venue Address</span>
              <input
                type="text"
                value={draft.venueAddress ?? draft.info.venueAddress ?? ''}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    venueAddress: e.target.value,
                    info: { ...d.info, venueAddress: e.target.value },
                  }))
                }
                placeholder="Komotinis 2, Thessaloniki 546 55"
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm sm:col-span-2">
              <span>Google Maps URL</span>
              <input
                type="url"
                value={draft.googleMapsUrl ?? draft.info.mapsUrl ?? ''}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    googleMapsUrl: e.target.value,
                    info: { ...d.info, mapsUrl: e.target.value },
                  }))
                }
                placeholder="https://maps.google.com/?q=..."
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Date (YYYY-MM-DD)</span>
              <input
                type="date"
                value={draft.date}
                onChange={(e) => applyDraft((d) => ({ ...d, date: e.target.value }))}
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Timezone (IANA)</span>
              <input
                type="text"
                value={draft.timezone ?? 'Europe/Athens'}
                onChange={(e) => applyDraft((d) => ({ ...d, timezone: e.target.value }))}
                placeholder="Europe/Athens"
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Theme Preset</span>
              <select
                value={draft.themePreset}
                onChange={(e) =>
                  applyDraft((d) => ({ ...d, themePreset: e.target.value as ThemePreset }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
              >
                <option value="devfest">devfest</option>
                <option value="build-with-ai">build-with-ai</option>
                <option value="default">default</option>
              </select>
            </label>
          </div>

          {/* Chapter Profile Editor */}
          <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-lg">Host Chapter Profile (Info Screen)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1 font-label text-label-sm">
                <span>Chapter Display Name</span>
                <input
                  type="text"
                  value={draft.chapter?.name ?? draft.chapterName}
                  onChange={(e) =>
                    applyDraft((d) => ({
                      ...d,
                      chapter: {
                        name: e.target.value,
                        logoUrl: d.chapter?.logoUrl ?? d.logoUrl,
                        description: d.chapter?.description ?? '',
                        socials: d.chapter?.socials ?? {},
                      },
                    }))
                  }
                  className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1 font-label text-label-sm">
                <span>Chapter Logo URL</span>
                <input
                  type="text"
                  value={draft.chapter?.logoUrl ?? ''}
                  onChange={(e) =>
                    applyDraft((d) => ({
                      ...d,
                      chapter: {
                        name: d.chapter?.name ?? d.chapterName,
                        logoUrl: e.target.value,
                        description: d.chapter?.description ?? '',
                        socials: d.chapter?.socials ?? {},
                      },
                    }))
                  }
                  placeholder="./assets/gdg-cloud-thessaloniki-logo.png"
                  className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Chapter Description</span>
              <textarea
                rows={2}
                value={draft.chapter?.description ?? ''}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    chapter: {
                      name: d.chapter?.name ?? d.chapterName,
                      logoUrl: d.chapter?.logoUrl ?? d.logoUrl,
                      description: e.target.value,
                      socials: d.chapter?.socials ?? {},
                    },
                  }))
                }
                className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-sm font-body text-body-sm"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
              {(
                [
                  { key: 'website', label: 'Website URL' },
                  { key: 'linkedin', label: 'LinkedIn URL' },
                  { key: 'instagram', label: 'Instagram URL' },
                  { key: 'github', label: 'GitHub URL' },
                ] as const
              ).map((field) => (
                <label key={field.key} className="flex flex-col gap-1 font-label text-label-sm">
                  <span>{field.label}</span>
                  <input
                    type="url"
                    value={draft.chapter?.socials?.[field.key] ?? ''}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        chapter: {
                          name: d.chapter?.name ?? d.chapterName,
                          logoUrl: d.chapter?.logoUrl ?? d.logoUrl,
                          description: d.chapter?.description ?? '',
                          socials: {
                            ...(d.chapter?.socials ?? {}),
                            [field.key]: e.target.value,
                          },
                        },
                      }))
                    }
                    placeholder="https://..."
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Logo & Favicon Tester */}
          <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
              <span className="font-label text-label-lg">
                Logo URL &amp; Automatic 64×64 Favicon Preview
              </span>
              <label className="cursor-pointer px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main font-label text-label-sm">
                Upload Local Image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
            <input
              type="text"
              value={draft.logoUrl ?? ''}
              onChange={(e) => applyDraft((d) => ({ ...d, logoUrl: e.target.value }))}
              placeholder="./assets/logo.png or https://..."
              className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-mono text-mono-sm"
            />
            <div className="flex items-center gap-gutter-xl pt-gutter-xs flex-wrap">
              <div className="flex items-center gap-gutter-sm">
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Header (max 44px):
                </span>
                {draft.logoUrl ? (
                  <img
                    src={draft.logoUrl}
                    alt="Header logo preview"
                    className="max-h-[44px] w-auto object-contain rounded-sm border border-light-outline-subtle bg-white p-1"
                  />
                ) : (
                  <span className="font-mono text-mono-sm">None</span>
                )}
              </div>
              <div className="flex items-center gap-gutter-sm">
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  64×64 Favicon:
                </span>
                {faviconPreview ? (
                  <img src={faviconPreview} alt="Favicon preview" className="w-8 h-8" />
                ) : (
                  <span className="font-mono text-mono-sm">N/A</span>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tab 2: Rooms (1-3) */}
      {activeTab === 'rooms' && (
        <section className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md no-print">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-title-md">Rooms / Tracks (1 to 3)</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                1 room renders a single-track timeline; 2–3 rooms render multi-track columns on desktop.
              </p>
            </div>
            <button
              type="button"
              disabled={draft.rooms.length >= 3}
              onClick={handleAddRoom}
              className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop disabled:opacity-40 font-label text-label-sm"
            >
              + Add Room
            </button>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {draft.rooms.map((room, idx) => (
              <div
                key={room.id}
                className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container grid grid-cols-1 sm:grid-cols-[1fr_1fr_140px_auto] gap-gutter-sm items-end"
              >
                <label className="flex flex-col gap-1 font-label text-label-sm">
                  <span>Room Name</span>
                  <input
                    type="text"
                    value={room.name}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        rooms: d.rooms.map((r, i) =>
                          i === idx ? { ...r, name: e.target.value } : r
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                  />
                </label>

                <label className="flex flex-col gap-1 font-label text-label-sm">
                  <span>Short Code (e.g. HALL A)</span>
                  <input
                    type="text"
                    value={room.shortCode}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        rooms: d.rooms.map((r, i) =>
                          i === idx ? { ...r, shortCode: e.target.value } : r
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
                  />
                </label>

                <label className="flex flex-col gap-1 font-label text-label-sm">
                  <span>Color Token</span>
                  <select
                    value={room.colorToken ?? 'main'}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        rooms: d.rooms.map((r, i) =>
                          i === idx
                            ? { ...r, colorToken: e.target.value as RoomColorToken }
                            : r
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
                  >
                    <option value="main">main</option>
                    <option value="workshop">workshop</option>
                    <option value="break">break</option>
                    <option value="raffle">raffle</option>
                  </select>
                </label>

                <button
                  type="button"
                  disabled={draft.rooms.length <= 1}
                  onClick={() => handleRemoveRoom(room.id)}
                  className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle disabled:opacity-40 font-label text-label-sm"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 3: Sessions & Speakers */}
      {activeTab === 'sessions' && (
        <section className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-gutter-lg items-start no-print">
          {/* Session List + Reorder */}
          <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-xs">
              <h2 className="font-title text-title-md">Sessions</h2>
              <button
                type="button"
                onClick={handleAddSession}
                className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop font-label text-label-sm"
              >
                + Add
              </button>
            </div>

            <div className="flex flex-col gap-gutter-xs max-h-[520px] overflow-y-auto pr-1">
              {draft.sessions.map((s, idx) => (
                <div
                  key={s.id}
                  className={`p-gutter-sm rounded-lg border-[1.5px] flex items-center justify-between gap-gutter-xs cursor-pointer ${s.id === selectedSessionId
                    ? 'border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main'
                    : 'border-light-outline-subtle dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container'
                    }`}
                  onClick={() => setSelectedSessionId(s.id)}
                >
                  <div className="min-w-0">
                    <div className="font-mono text-mono-sm tabular-nums">{s.startTime}</div>
                    <div className="font-label text-label-sm truncate">{s.title}</div>
                  </div>
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveSession(idx, -1);
                      }}
                      aria-label="Move session up"
                      className="text-[12px] px-1 rounded border border-light-outline-subtle disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.sessions.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveSession(idx, 1);
                      }}
                      aria-label="Move session down"
                      className="text-[12px] px-1 rounded border border-light-outline-subtle disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Session Editor */}
          {activeSession ? (
            <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Editing Session #{activeSessionIndex + 1} ({activeSession.id})
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteSession(activeSession.id)}
                  className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle font-label text-label-sm"
                >
                  Delete Session
                </button>
              </div>

              <label className="flex flex-col gap-1 font-label text-label-sm">
                <span>Title</span>
                <input
                  type="text"
                  value={activeSession.title}
                  onChange={(e) =>
                    applyDraft((d) => ({
                      ...d,
                      sessions: d.sessions.map((s) =>
                        s.id === activeSession.id ? { ...s, title: e.target.value } : s
                      ),
                    }))
                  }
                  className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
                />
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                <label className="flex flex-col gap-1 font-label text-label-sm">
                  <span>Room</span>
                  <select
                    value={activeSession.roomId}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id ? { ...s, roomId: e.target.value } : s
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-mono-sm"
                  >
                    {draft.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 font-label text-label-sm">
                  <span>Type</span>
                  <select
                    value={activeSession.type}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id
                            ? { ...s, type: e.target.value as SessionType }
                            : s
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-mono-sm"
                  >
                    <option value="talk">talk</option>
                    <option value="workshop">workshop</option>
                    <option value="keynote">keynote</option>
                    <option value="break">break</option>
                    <option value="raffle">raffle</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1 font-label text-label-sm">
                  <span>Start Time</span>
                  <input
                    type="text"
                    value={activeSession.startTime}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id
                            ? { ...s, startTime: e.target.value }
                            : s
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-mono-sm"
                  />
                </label>

                <label className="flex flex-col gap-1 font-label text-label-sm">
                  <span>End Time</span>
                  <input
                    type="text"
                    value={activeSession.endTime}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id
                            ? { ...s, endTime: e.target.value }
                            : s
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-mono-sm"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 font-label text-label-sm">
                <span>Abstract / Description</span>
                <textarea
                  rows={4}
                  value={activeSession.abstract}
                  onChange={(e) =>
                    applyDraft((d) => ({
                      ...d,
                      sessions: d.sessions.map((s) =>
                        s.id === activeSession.id ? { ...s, abstract: e.target.value } : s
                      ),
                    }))
                  }
                  className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container p-gutter-sm font-body text-body-sm"
                />
              </label>

              {/* Speakers */}
              <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-subtle dark:border-dark-outline-subtle">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-lg">Speakers</span>
                  <button
                    type="button"
                    onClick={() => {
                      const newSpeaker: Speaker = {
                        name: 'New Speaker',
                        role: 'Engineer',
                        company: '',
                        avatarUrl: '',
                        bio: '',
                        socials: {},
                      };
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id
                            ? { ...s, speakers: [...s.speakers, newSpeaker] }
                            : s
                        ),
                      }));
                    }}
                    className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm"
                  >
                    + Add Speaker
                  </button>
                </div>

                {activeSession.speakers.map((sp, spIdx) => (
                  <div
                    key={spIdx}
                    className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-mono-sm">Speaker #{spIdx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          applyDraft((d) => ({
                            ...d,
                            sessions: d.sessions.map((s) =>
                              s.id === activeSession.id
                                ? {
                                  ...s,
                                  speakers: s.speakers.filter((_, i) => i !== spIdx),
                                }
                                : s
                            ),
                          }))
                        }
                        className="font-mono text-mono-sm text-google-red"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                      <input
                        type="text"
                        placeholder="Full Name"
                        value={sp.name}
                        onChange={(e) =>
                          applyDraft((d) => ({
                            ...d,
                            sessions: d.sessions.map((s) =>
                              s.id === activeSession.id
                                ? {
                                  ...s,
                                  speakers: s.speakers.map((item, i) =>
                                    i === spIdx ? { ...item, name: e.target.value } : item
                                  ),
                                }
                                : s
                            ),
                          }))
                        }
                        className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                      />
                      <input
                        type="text"
                        placeholder="Role / Title"
                        value={sp.role}
                        onChange={(e) =>
                          applyDraft((d) => ({
                            ...d,
                            sessions: d.sessions.map((s) =>
                              s.id === activeSession.id
                                ? {
                                  ...s,
                                  speakers: s.speakers.map((item, i) =>
                                    i === spIdx ? { ...item, role: e.target.value } : item
                                  ),
                                }
                                : s
                            ),
                          }))
                        }
                        className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                      />
                      <input
                        type="text"
                        placeholder="Company"
                        value={sp.company}
                        onChange={(e) =>
                          applyDraft((d) => ({
                            ...d,
                            sessions: d.sessions.map((s) =>
                              s.id === activeSession.id
                                ? {
                                  ...s,
                                  speakers: s.speakers.map((item, i) =>
                                    i === spIdx ? { ...item, company: e.target.value } : item
                                  ),
                                }
                                : s
                            ),
                          }))
                        }
                        className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                      />
                      <input
                        type="text"
                        placeholder="Photo URL (avatarUrl)"
                        value={sp.avatarUrl ?? ''}
                        onChange={(e) =>
                          applyDraft((d) => ({
                            ...d,
                            sessions: d.sessions.map((s) =>
                              s.id === activeSession.id
                                ? {
                                  ...s,
                                  speakers: s.speakers.map((item, i) =>
                                    i === spIdx
                                      ? { ...item, avatarUrl: e.target.value }
                                      : item
                                  ),
                                }
                                : s
                            ),
                          }))
                        }
                        className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-gutter-xs flex-wrap">
                        <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Recommended path: ./assets/speakers/{draft.eventId}/speaker-name.jpg
                        </span>
                        <label className="cursor-pointer px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main font-label text-label-sm">
                          Preview Local Photo
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  const dataUrl = reader.result;
                                  applyDraft((d) => ({
                                    ...d,
                                    sessions: d.sessions.map((s) =>
                                      s.id === activeSession.id
                                        ? {
                                          ...s,
                                          speakers: s.speakers.map((item, i) =>
                                            i === spIdx
                                              ? { ...item, avatarUrl: dataUrl }
                                              : item
                                          ),
                                        }
                                        : s
                                    ),
                                  }));
                                }
                              };
                              reader.readAsDataURL(file);
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {sp.avatarUrl && (
                        <div className="flex items-center gap-gutter-sm pt-1">
                          <img
                            src={sp.avatarUrl}
                            alt={sp.name}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-10 h-10 rounded-full object-cover border-[1.5px] border-light-outline dark:border-dark-outline"
                          />
                          <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {sp.avatarUrl.startsWith('data:')
                              ? 'Local preview embedded (replace with ./assets/speakers/... before committing)'
                              : sp.avatarUrl}
                          </span>
                        </div>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Speaker Bio"
                      value={sp.bio ?? ''}
                      onChange={(e) =>
                        applyDraft((d) => ({
                          ...d,
                          sessions: d.sessions.map((s) =>
                            s.id === activeSession.id
                              ? {
                                ...s,
                                speakers: s.speakers.map((item, i) =>
                                  i === spIdx ? { ...item, bio: e.target.value } : item
                                ),
                              }
                              : s
                          ),
                        }))
                      }
                      className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xs font-body text-body-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xl text-center">
              Select or add a session to edit.
            </div>
          )}
        </section>
      )}

      {/* Tab 4: Quizzes, Raffles & Printable QR Sheet */}
      {activeTab === 'activities' && (
        <section className="flex flex-col gap-gutter-lg">
          <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex items-center justify-between gap-gutter-md flex-wrap no-print">
            <div>
              <h2 className="font-headline text-title-md">
                Quizzes, Raffles &amp; Printable QR Sheet
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Configure Google Forms links, back up activities JSON, or print booth QR sheets.
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <label className="cursor-pointer px-gutter-md py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm">
                Import Activities (.json)
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportActivitiesJson}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={handleExportActivitiesJson}
                className="px-gutter-md py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm"
              >
                Export Activities (.json)
              </button>
              <button
                type="button"
                onClick={handleAddActivity}
                className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop font-label text-label-sm"
              >
                + Add Activity
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
              >
                <span className="material-symbols-outlined text-[18px]">print</span>
                <span>Print QR Sheet</span>
              </button>
            </div>
          </div>

          {/* Printable Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
            {activities.map((act, idx) => (
              <div
                key={act.id}
                className="rounded-xl border-[1.5px] border-[#1E1E1E] bg-white text-[#1E1E1E] p-gutter-lg flex flex-col items-center text-center gap-gutter-sm break-inside-avoid"
              >
                <div className="w-full flex items-center justify-between gap-gutter-xs no-print">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    Activity #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      applyDraft((d) => ({
                        ...d,
                        activities: getEventActivities(d).filter((_, i) => i !== idx),
                        raffles: undefined,
                      }))
                    }
                    className="font-mono text-mono-sm text-google-red"
                  >
                    Remove
                  </button>
                </div>

                <span
                  className={`font-mono text-mono-sm px-gutter-md py-0.5 rounded-full border-[1.5px] border-[#1E1E1E] ${act.type === 'quiz' ? 'bg-[#C3ECF6]' : 'bg-[#F8D8D8]'
                    }`}
                >
                  {act.type.toUpperCase()}
                </span>

                {activityQrMap[act.id] && (
                  <img
                    src={activityQrMap[act.id]}
                    alt={`QR code for ${act.title}`}
                    className="w-48 h-48 border-[1.5px] border-[#1E1E1E] rounded-lg p-1 bg-white"
                  />
                )}

                <span className="font-mono text-mono-md px-gutter-md py-0.5 rounded-full border-[1.5px] border-[#1E1E1E] bg-[#FFE7A5]">
                  {act.code}
                </span>
                <h3 className="font-headline text-headline-lg-mobile">{act.title}</h3>
                <p className="font-label text-label-sm">
                  {act.sponsor} • {act.prize}
                </p>
                <p className="font-body text-body-sm text-[#5F6368]">
                  Scan with GDG Event Companion app &amp; complete the form
                </p>

                {/* Per-Activity CSV & Stage Spinner Controls (Hidden in Print) */}
                <div className="w-full p-gutter-sm rounded-lg border-[1.5px] border-[#1E1E1E] bg-[#F7F7F7] flex flex-col gap-gutter-xs no-print">
                  {(() => {
                    const pool = activityPools[act.id] ?? EMPTY_POOL;
                    const hasCsv =
                      pool.initialPool.length > 0 ||
                      pool.pool.length > 0 ||
                      pool.winners.length > 0;
                    return (
                      <>
                        <div className="flex items-center justify-between gap-gutter-xs flex-wrap">
                          <span
                            className={`font-mono text-[11px] px-2 py-0.5 rounded-full border border-[#1E1E1E] ${hasCsv ? 'bg-[#CCF6C5]' : 'bg-white text-[#5F6368]'
                              }`}
                          >
                            {hasCsv
                              ? `Ready: ${pool.pool.length} participants • ${pool.winners.length} winners`
                              : 'No CSV uploaded yet'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <label className="cursor-pointer px-2.5 py-1 rounded-full border-[1.5px] border-[#1E1E1E] bg-[#C3ECF6] font-label text-label-sm">
                              Import CSV
                              <input
                                type="file"
                                accept=".csv,text/csv"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    const text =
                                      typeof reader.result === 'string'
                                        ? reader.result
                                        : '';
                                    const { participants } = importCsvTextToPool(text);
                                    savePoolState(draft.eventId, act.id, {
                                      initialPool: participants,
                                      pool: participants,
                                      winners: [],
                                      absent: [],
                                    });
                                    setPoolRefreshTick((t) => t + 1);
                                  };
                                  reader.readAsText(file);
                                  e.target.value = '';
                                }}
                                className="hidden"
                              />
                            </label>
                            {hasCsv && (
                              <button
                                type="button"
                                onClick={() => {
                                  savePoolState(draft.eventId, act.id, EMPTY_POOL);
                                  setPoolRefreshTick((t) => t + 1);
                                }}
                                className="px-2 py-1 rounded-full border-[1.5px] border-[#1E1E1E] bg-white font-mono text-[11px] text-[#EA4335]"
                              >
                                Clear CSV
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-gutter-xs flex-wrap pt-1">
                          {pool.winners.length > 0 && (
                            <button
                              type="button"
                              onClick={() => exportWinnersCsv(act, pool.winners)}
                              className="px-2.5 py-1 rounded-full border-[1.5px] border-[#1E1E1E] bg-white font-label text-label-sm"
                            >
                              Export Winners (.csv)
                            </button>
                          )}
                          <a
                            href={`#/spinner/${encodeURIComponent(act.id)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto inline-flex items-center gap-1 px-gutter-md py-1 rounded-full border-[1.5px] border-[#1E1E1E] bg-[#4285F4] text-white font-label text-label-sm shadow-[2px_2px_0px_#1E1E1E]"
                          >
                            <span>Launch Stage Spinner</span>
                            <span className="material-symbols-outlined text-[15px]">
                              open_in_new
                            </span>
                          </a>
                        </div>
                      </>
                    );
                  })()}
                </div>

                {/* Inline Edit Inputs (Hidden in Print) */}
                <div className="w-full flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-subtle no-print">
                  <div className="grid grid-cols-2 gap-gutter-xs">
                    <select
                      aria-label="Activity type"
                      value={act.type}
                      onChange={(e) =>
                        applyDraft((d) => ({
                          ...d,
                          activities: getEventActivities(d).map((item, i) =>
                            i === idx
                              ? { ...item, type: e.target.value as ActivityType }
                              : item
                          ),
                          raffles: undefined,
                        }))
                      }
                      className="rounded-full border-[1.5px] border-[#1E1E1E] bg-[#F7F7F7] px-gutter-md py-1 font-mono text-mono-sm"
                    >
                      <option value="raffle">raffle</option>
                      <option value="quiz">quiz</option>
                    </select>
                    <input
                      type="text"
                      aria-label="Activity code"
                      value={act.code}
                      onChange={(e) =>
                        applyDraft((d) => ({
                          ...d,
                          activities: getEventActivities(d).map((item, i) =>
                            i === idx ? { ...item, code: e.target.value } : item
                          ),
                          raffles: undefined,
                        }))
                      }
                      className="rounded-full border-[1.5px] border-[#1E1E1E] bg-[#F7F7F7] px-gutter-md py-1 font-mono text-mono-sm"
                    />
                  </div>
                  <input
                    type="text"
                    aria-label="Activity title"
                    value={act.title}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        activities: getEventActivities(d).map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item
                        ),
                        raffles: undefined,
                      }))
                    }
                    className="rounded-full border-[1.5px] border-[#1E1E1E] bg-[#F7F7F7] px-gutter-md py-1 font-body text-body-sm"
                  />
                  <div className="grid grid-cols-2 gap-gutter-xs">
                    <input
                      type="text"
                      aria-label="Activity sponsor"
                      value={act.sponsor}
                      onChange={(e) =>
                        applyDraft((d) => ({
                          ...d,
                          activities: getEventActivities(d).map((item, i) =>
                            i === idx ? { ...item, sponsor: e.target.value } : item
                          ),
                          raffles: undefined,
                        }))
                      }
                      className="rounded-full border-[1.5px] border-[#1E1E1E] bg-[#F7F7F7] px-gutter-md py-1 font-body text-body-sm"
                    />
                    <input
                      type="text"
                      aria-label="Activity prize"
                      value={act.prize}
                      onChange={(e) =>
                        applyDraft((d) => ({
                          ...d,
                          activities: getEventActivities(d).map((item, i) =>
                            i === idx ? { ...item, prize: e.target.value } : item
                          ),
                          raffles: undefined,
                        }))
                      }
                      className="rounded-full border-[1.5px] border-[#1E1E1E] bg-[#F7F7F7] px-gutter-md py-1 font-body text-body-sm"
                    />
                  </div>
                  <input
                    type="url"
                    aria-label="Google Form URL"
                    placeholder="https://docs.google.com/forms/d/e/.../viewform"
                    value={act.formUrl ?? ''}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        activities: getEventActivities(d).map((item, i) =>
                          i === idx ? { ...item, formUrl: e.target.value } : item
                        ),
                        raffles: undefined,
                      }))
                    }
                    className="rounded-full border-[1.5px] border-[#1E1E1E] bg-[#F7F7F7] px-gutter-md py-1 font-mono text-mono-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 5: Stage Spinner */}
      {activeTab === 'spinner' && (
        <StageSpinner eventId={draft.eventId} activities={activities} />
      )}

      {/* Tab 5: Raw JSON */}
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

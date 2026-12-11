import { ChangeEvent } from 'react';
import {
  Activity,
  ActivityType,
  EventData,
  getEventActivities,
} from '../../types/event';
import {
  EMPTY_POOL,
  exportWinnersCsv,
  importCsvTextToPool,
  PoolState,
  savePoolState,
} from '../../utils/spinnerPool';

export type QrEncodingMode = 'app-link' | 'direct-form';

interface ActivitiesTabProps {
  draft: EventData;
  activities: Activity[];
  activityQrMap: Record<string, string>;
  activityPools: Record<string, PoolState>;
  qrMode: QrEncodingMode;
  appBaseUrl: string;
  onChangeQrMode: (mode: QrEncodingMode) => void;
  onChangeAppBaseUrl: (url: string) => void;
  applyDraft: (updater: (prev: EventData) => EventData) => void;
  onRefreshPools: () => void;
  onExportActivitiesJson: () => void;
  onImportActivitiesJson: (e: ChangeEvent<HTMLInputElement>) => void;
  onLoadExampleActivities: () => void;
}

export function ActivitiesTab({
  draft,
  activities,
  activityQrMap,
  activityPools,
  qrMode,
  appBaseUrl,
  onChangeQrMode,
  onChangeAppBaseUrl,
  applyDraft,
  onRefreshPools,
  onExportActivitiesJson,
  onImportActivitiesJson,
  onLoadExampleActivities,
}: ActivitiesTabProps) {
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

  return (
    <section className="flex flex-col gap-gutter-lg">
      <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex items-center justify-between gap-gutter-md flex-wrap no-print">
        <div>
          <h2 className="font-headline text-title-md">
            Quizzes, Raffles &amp; Printable QR Sheet
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Configure Google Forms links, back up tagged activities JSON, or print booth QR sheets.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm flex-wrap">
          <button
            type="button"
            onClick={onLoadExampleActivities}
            className="px-gutter-md py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break font-label text-label-sm"
          >
            Load Example Activities
          </button>
          <label className="cursor-pointer px-gutter-md py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm">
            Import Activities (.json)
            <input
              type="file"
              accept=".json,application/json"
              onChange={onImportActivitiesJson}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={onExportActivitiesJson}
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

      {/* QR Mode & Base URL Controls (Hidden in Print) */}
      <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-md flex flex-col gap-gutter-sm no-print">
        <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
          <span className="font-label text-label-sm">QR Encoding Mode:</span>
          <div className="flex items-center gap-gutter-xs flex-wrap">
            <button
              type="button"
              onClick={() => onChangeQrMode('app-link')}
              aria-pressed={qrMode === 'app-link'}
              className={`px-gutter-md py-1 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-sm ${
                qrMode === 'app-link'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container'
              }`}
            >
              App Tracking Link (#/engage?code=...)
            </button>
            <button
              type="button"
              onClick={() => onChangeQrMode('direct-form')}
              aria-pressed={qrMode === 'direct-form'}
              className={`px-gutter-md py-1 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-sm ${
                qrMode === 'direct-form'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container'
              }`}
            >
              Direct Google Form URL (activity.formUrl)
            </button>
          </div>
        </div>

        {qrMode === 'app-link' && (
          <label className="flex flex-col sm:flex-row sm:items-center gap-gutter-sm font-label text-label-sm">
            <span className="shrink-0">App Base URL:</span>
            <input
              type="url"
              value={appBaseUrl}
              onChange={(e) => onChangeAppBaseUrl(e.target.value)}
              placeholder="https://gdg-cloud-thessaloniki.github.io/GDG-Event-Companion"
              className="flex-1 min-w-0 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-1 font-mono text-mono-sm"
            />
          </label>
        )}
      </div>

      {/* Printable Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
        {activities.map((act, idx) => {
          const pool = activityPools[act.id] ?? EMPTY_POOL;
          const hasCsv =
            pool.initialPool.length > 0 ||
            pool.pool.length > 0 ||
            pool.winners.length > 0;

          return (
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
                className={`font-mono text-mono-sm px-gutter-md py-0.5 rounded-full border-[1.5px] border-[#1E1E1E] ${
                  act.type === 'quiz' ? 'bg-[#C3ECF6]' : 'bg-[#F8D8D8]'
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
                <div className="flex items-center justify-between gap-gutter-xs flex-wrap">
                  <span
                    className={`font-mono text-[11px] px-2 py-0.5 rounded-full border border-[#1E1E1E] ${
                      hasCsv ? 'bg-[#CCF6C5]' : 'bg-white text-[#5F6368]'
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
                              typeof reader.result === 'string' ? reader.result : '';
                            const { participants } = importCsvTextToPool(text);
                            savePoolState(draft.eventId, act.id, {
                              initialPool: participants,
                              pool: participants,
                              winners: [],
                              absent: [],
                            });
                            onRefreshPools();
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
                          onRefreshPools();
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
          );
        })}
      </div>
    </section>
  );
}

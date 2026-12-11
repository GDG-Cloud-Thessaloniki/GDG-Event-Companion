import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  AppTab,
  DemoTimeConfig,
  EventData,
  getEventActivities,
  ParticipationEntry,
  Session,
} from './types/event';
import { useEventData } from './hooks/useEventData';
import { useTheme } from './hooks/useTheme';
import { useDynamicFavicon } from './hooks/useDynamicFavicon';
import { getNamespacedKey, readStorage, writeStorage } from './utils/storage';
import { isSessionLive } from './utils/time';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { ScheduleView } from './views/ScheduleView';

const MyAgendaView = lazy(() =>
  import('./views/MyAgendaView').then((m) => ({ default: m.MyAgendaView }))
);
const EngageView = lazy(() =>
  import('./views/EngageView').then((m) => ({ default: m.EngageView }))
);
const InfoView = lazy(() =>
  import('./views/InfoView').then((m) => ({ default: m.InfoView }))
);
const SessionDetailView = lazy(() =>
  import('./views/SessionDetailView').then((m) => ({ default: m.SessionDetailView }))
);
const OrganizerView = lazy(() =>
  import('./views/OrganizerView').then((m) => ({ default: m.OrganizerView }))
);
const SpeakersView = lazy(() =>
  import('./views/SpeakersView').then((m) => ({ default: m.SpeakersView }))
);
const StageSpinnerView = lazy(() =>
  import('./views/StageSpinnerView').then((m) => ({ default: m.StageSpinnerView }))
);

function RouteFallback() {
  return (
    <div className="py-16 flex flex-col items-center justify-center gap-gutter-sm">
      <div className="w-12 h-12 rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main flex items-center justify-center">
        <span className="font-mono text-mono-md">{'{ }'}</span>
      </div>
      <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Loading view...
      </span>
    </div>
  );
}

const PREVIEW_DRAFT_KEY = 'gdg_companion_preview_draft';

interface HashRoute {
  tab: AppTab;
  sessionId: string | null;
  isOrganizer: boolean;
  spinnerActivityId: string | null;
  engageCode: string | null;
}

function parseHashRoute(): HashRoute {
  const fullHash = window.location.hash.replace(/^#/, '');
  const [pathPart, queryPart = ''] = fullHash.split('?');
  const searchParams = new URLSearchParams(queryPart);

  if (pathPart === '/organizer') {
    return {
      tab: 'schedule',
      sessionId: null,
      isOrganizer: true,
      spinnerActivityId: null,
      engageCode: null,
    };
  }
  if (pathPart.startsWith('/spinner/')) {
    const id = decodeURIComponent(pathPart.slice('/spinner/'.length));
    return {
      tab: 'schedule',
      sessionId: null,
      isOrganizer: false,
      spinnerActivityId: id || null,
      engageCode: null,
    };
  }
  if (pathPart.startsWith('/session/')) {
    const id = decodeURIComponent(pathPart.slice('/session/'.length));
    return {
      tab: 'schedule',
      sessionId: id || null,
      isOrganizer: false,
      spinnerActivityId: null,
      engageCode: null,
    };
  }
  if (pathPart === '/speakers') {
    return {
      tab: 'speakers',
      sessionId: null,
      isOrganizer: false,
      spinnerActivityId: null,
      engageCode: null,
    };
  }
  if (pathPart === '/agenda') {
    return {
      tab: 'agenda',
      sessionId: null,
      isOrganizer: false,
      spinnerActivityId: null,
      engageCode: null,
    };
  }
  if (pathPart === '/engage' || pathPart === '/raffle') {
    return {
      tab: 'engage',
      sessionId: null,
      isOrganizer: false,
      spinnerActivityId: null,
      engageCode: searchParams.get('code')?.trim() || null,
    };
  }
  if (pathPart === '/info') {
    return {
      tab: 'info',
      sessionId: null,
      isOrganizer: false,
      spinnerActivityId: null,
      engageCode: null,
    };
  }
  return {
    tab: 'schedule',
    sessionId: null,
    isOrganizer: false,
    spinnerActivityId: null,
    engageCode: null,
  };
}

function readPreviewDraft(): EventData | null {
  try {
    const raw = sessionStorage.getItem(PREVIEW_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as EventData;
  } catch {
    return null;
  }
}

export function App() {
  const { event: loadedEvent, loading, error, reload } = useEventData();
  const [previewDraft, setPreviewDraft] = useState<EventData | null>(() => readPreviewDraft());

  const event = previewDraft ?? loadedEvent;

  const { theme, toggleTheme } = useTheme(event?.eventId);
  useDynamicFavicon(event);

  const [route, setRoute] = useState<HashRoute>(() => parseHashRoute());
  const [now, setNow] = useState<Date>(() => new Date());

  const [savedSessionIds, setSavedSessionIds] = useState<string[]>([]);
  const [participations, setParticipations] = useState<ParticipationEntry[]>([]);
  const [demoTime, setDemoTime] = useState<DemoTimeConfig>({
    enabled: false,
    time: '11:30',
  });

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTab = useCallback((tab: AppTab) => {
    const nextHash = tab === 'schedule' ? '#/' : `#/${tab}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute({
        tab,
        sessionId: null,
        isOrganizer: false,
        spinnerActivityId: null,
        engageCode: null,
      });
    }
  }, []);

  const navigateSession = useCallback((session: Session) => {
    window.location.hash = `#/session/${encodeURIComponent(session.id)}`;
  }, []);

  const navigateBackFromSession = useCallback(() => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      navigateTab('schedule');
    }
  }, [navigateTab]);

  const handlePreviewLive = useCallback(
    (draft: EventData) => {
      try {
        sessionStorage.setItem(PREVIEW_DRAFT_KEY, JSON.stringify(draft));
      } catch {
        // Ignore sessionStorage errors
      }
      setPreviewDraft(draft);
      navigateTab('schedule');
    },
    [navigateTab]
  );

  const handleClearPreview = useCallback(() => {
    try {
      sessionStorage.removeItem(PREVIEW_DRAFT_KEY);
    } catch {
      // Ignore
    }
    setPreviewDraft(null);
    setDemoTime({ enabled: false, time: '11:30' });
    if (event) {
      writeStorage(getNamespacedKey(event.eventId, 'demo_time'), {
        enabled: false,
        time: '11:30',
      });
    }
  }, [event]);

  // Load namespaced state once event is ready
  useEffect(() => {
    if (!event) return;
    setSavedSessionIds(readStorage<string[]>(getNamespacedKey(event.eventId, 'agenda'), []));
    setParticipations(
      readStorage<ParticipationEntry[]>(
        getNamespacedKey(event.eventId, 'participations'),
        []
      )
    );
    setDemoTime(
      readStorage<DemoTimeConfig>(getNamespacedKey(event.eventId, 'demo_time'), {
        enabled: false,
        time: '11:30',
      })
    );
  }, [event]);

  // Keep clock fresh every 30s for live session highlighting
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const handleToggleSave = (sessionId: string) => {
    if (!event) return;
    setSavedSessionIds((prev) => {
      const next = prev.includes(sessionId)
        ? prev.filter((id) => id !== sessionId)
        : [...prev, sessionId];
      writeStorage(getNamespacedKey(event.eventId, 'agenda'), next);
      return next;
    });
  };

  const handleChangeDemoTime = (config: DemoTimeConfig) => {
    setDemoTime(config);
    if (event) {
      writeStorage(getNamespacedKey(event.eventId, 'demo_time'), config);
    }
  };

  const handleRedeemCode = useCallback(
    (
      rawInput: string
    ): { ok: boolean; message: string; entry?: ParticipationEntry } => {
      if (!event) {
        return { ok: false, message: 'Event data is still loading.' };
      }

      let trimmed = rawInput.trim();
      if (!trimmed) {
        return { ok: false, message: 'Please enter a valid activity code.' };
      }

      // Extract ?code=... if a full app deep-link URL was scanned
      const codeMatch = trimmed.match(/[?#&]code=([^&]+)/i);
      if (codeMatch && codeMatch[1]) {
        try {
          trimmed = decodeURIComponent(codeMatch[1]).trim();
        } catch {
          trimmed = codeMatch[1].trim();
        }
      }

      const activities = getEventActivities(event);
      const normalizedCode = trimmed.toUpperCase();
      const normalizedUrl = trimmed.replace(/\/+$/, '').toLowerCase();

      const matchedActivity = activities.find(
        (act) =>
          act.code.toUpperCase() === normalizedCode ||
          (act.formUrl &&
            act.formUrl.replace(/\/+$/, '').toLowerCase() === normalizedUrl)
      );

      const isGenericValid = /^GDG-RAFFLE-[A-Z0-9-]+$/i.test(normalizedCode);

      if (!matchedActivity && !isGenericValid) {
        return {
          ok: false,
          message: `Unrecognized code "${trimmed}". Check the QR code or enter a valid activity code.`,
        };
      }

      const targetCode = matchedActivity
        ? matchedActivity.code.toUpperCase()
        : normalizedCode;
      const existingEntry = participations.find(
        (entry) =>
          entry.code.toUpperCase() === targetCode ||
          (matchedActivity && entry.activityId === matchedActivity.id)
      );

      if (existingEntry) {
        return {
          ok: false,
          message: 'You have already registered this activity.',
          entry: existingEntry,
        };
      }

      const yearShort = event.eventYear.slice(-2) || '26';
      const ticketNumber = Math.floor(1000 + Math.random() * 9000);
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      const newEntry: ParticipationEntry = {
        id: `${Date.now()}-${ticketNumber}`,
        ticketId: `#DF${yearShort}-${ticketNumber}`,
        activityId: matchedActivity?.id ?? targetCode,
        code: targetCode,
        type: matchedActivity?.type ?? 'raffle',
        title: matchedActivity?.title ?? `Community Check-In (${targetCode})`,
        sponsor: matchedActivity?.sponsor ?? event.chapterName,
        prize: matchedActivity?.prize ?? 'DevFest Swag & Prize Draw',
        formUrl: matchedActivity?.formUrl,
        scannedAt: `Today • ${timeLabel}`,
        status: matchedActivity?.status ?? 'active',
      };

      const nextEntries = [newEntry, ...participations];
      setParticipations(nextEntries);
      writeStorage(getNamespacedKey(event.eventId, 'participations'), nextEntries);

      return {
        ok: true,
        message: `Ticket ${newEntry.ticketId} recorded for ${newEntry.title}!`,
        entry: newEntry,
      };
    },
    [event, participations]
  );

  if (loading && !event) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-gutter-xl gap-gutter-md">
        <div className="w-16 h-16 rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main flex items-center justify-center">
          <span className="font-mono text-title-md">{'{ }'}</span>
        </div>
        <p className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Loading event.json...
        </p>
      </div>
    );
  }

  if ((error || !event) && !previewDraft) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-gutter-xl gap-gutter-md text-center">
        <div className="w-16 h-16 rounded-xl border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle flex items-center justify-center">
          <span className="material-symbols-outlined text-[28px] text-google-red">error</span>
        </div>
        <h1 className="font-headline text-headline-lg-mobile">Could not load event data</h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
          {error ?? 'Verify that public/data/event.json exists and is valid JSON.'}
        </p>
        <button
          type="button"
          onClick={reload}
          className="px-gutter-xl py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!event) return null;

  if (route.spinnerActivityId) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <StageSpinnerView
          event={event}
          activityId={route.spinnerActivityId}
          theme={theme}
          onToggleTheme={toggleTheme}
          onSelectActivity={(nextId) => {
            window.location.hash = `#/spinner/${encodeURIComponent(nextId)}`;
          }}
        />
      </Suspense>
    );
  }

  const detailSession = route.sessionId
    ? event.sessions.find((s) => s.id === route.sessionId) ?? null
    : null;
  const detailRoom = detailSession
    ? event.rooms.find((r) => r.id === detailSession.roomId)
    : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-on-canvas dark:text-dark-on-canvas">
      <Header
        event={event}
        activeTab={route.tab}
        onTabChange={navigateTab}
        theme={theme}
        onToggleTheme={toggleTheme}
        agendaCount={savedSessionIds.length}
      />

      {previewDraft && !route.isOrganizer && (
        <div className="bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break border-b-[1.5px] border-light-outline dark:border-dark-outline px-gutter-lg py-gutter-xs flex items-center justify-between gap-gutter-sm flex-wrap no-print">
          <span className="font-mono text-mono-sm">
            PREVIEW MODE{demoTime.enabled ? ` • Simulated Time ${demoTime.time}` : ''}: Viewing organizer draft
          </span>
          <div className="flex items-center gap-gutter-sm">
            <a
              href="#/organizer"
              className="font-label text-label-sm underline"
            >
              Back to Organizer
            </a>
            <button
              type="button"
              onClick={handleClearPreview}
              className="px-gutter-md py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-sm"
            >
              Exit Preview Mode
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-lg md:px-gutter-xl pt-gutter-lg md:pt-gutter-xl pb-24 md:pb-12">
        <Suspense fallback={<RouteFallback />}>
          {route.isOrganizer ? (
          <OrganizerView
            event={event}
            hasPreviewDraft={Boolean(previewDraft)}
            demoTime={demoTime}
            onChangeDemoTime={handleChangeDemoTime}
            onExitOrganizer={() => navigateTab('schedule')}
            onPreviewLive={handlePreviewLive}
            onClearPreview={handleClearPreview}
          />
        ) : route.sessionId ? (
          <SessionDetailView
            session={detailSession}
            room={detailRoom}
            isLive={
              detailSession
                ? isSessionLive(
                  detailSession,
                  event.date,
                  now,
                  demoTime,
                  event.timezone || 'Europe/Athens'
                )
                : false
            }
            isSaved={
              detailSession ? savedSessionIds.includes(detailSession.id) : false
            }
            onBack={navigateBackFromSession}
            onToggleSave={handleToggleSave}
          />
        ) : (
          <>
            {route.tab === 'schedule' && (
              <ScheduleView
                event={event}
                now={now}
                demoTime={demoTime}
                savedSessionIds={savedSessionIds}
                raffleEntries={participations}
                onToggleSave={handleToggleSave}
                onSelectSession={navigateSession}
                onNavigateTab={navigateTab}
              />
            )}

            {route.tab === 'speakers' && (
              <SpeakersView
                event={event}
                savedSessionIds={savedSessionIds}
                onToggleSave={handleToggleSave}
                onSelectSession={navigateSession}
              />
            )}

            {route.tab === 'agenda' && (
              <MyAgendaView
                event={event}
                now={now}
                demoTime={demoTime}
                savedSessionIds={savedSessionIds}
                onToggleSave={handleToggleSave}
                onSelectSession={navigateSession}
                onBrowseSchedule={() => navigateTab('schedule')}
              />
            )}

            {route.tab === 'engage' && (
              <EngageView
                event={event}
                entries={participations}
                initialCode={route.engageCode}
                onConsumeInitialCode={() => {
                  window.history.replaceState(null, '', '#/engage');
                }}
                onRedeemCode={handleRedeemCode}
              />
            )}

            {route.tab === 'info' && <InfoView event={event} />}
          </>
        )}
        </Suspense>
      </main>

      {!route.isOrganizer && (
        <>
          <footer className="hidden md:flex items-center justify-between gap-gutter-md max-w-[1440px] w-full mx-auto px-gutter-xl py-gutter-lg border-t-[1.5px] border-light-outline-subtle dark:border-dark-outline-subtle font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant no-print">
            <span>
              {'{ '}
              {event.chapterName}
              {' }'}
            </span>
            <span>
              {event.eventName} {event.eventYear}
            </span>
          </footer>

          <BottomNav
            activeTab={route.tab}
            onTabChange={navigateTab}
            agendaCount={savedSessionIds.length}
            raffleCount={participations.length}
          />
        </>
      )}
    </div>
  );
}

export default App;

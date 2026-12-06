import { useEffect, useState } from 'react';
import { AppTab, DemoTimeConfig, RaffleEntry, Session } from './types/event';
import { useEventData } from './hooks/useEventData';
import { useTheme } from './hooks/useTheme';
import { getNamespacedKey, readStorage, writeStorage } from './utils/storage';
import { isSessionLive } from './utils/time';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { SessionDetailModal } from './components/SessionDetailModal';
import { ScheduleView } from './views/ScheduleView';
import { MyAgendaView } from './views/MyAgendaView';
import { QrRaffleView } from './views/QrRaffleView';
import { InfoView } from './views/InfoView';

export function App() {
  const { event, loading, error, reload } = useEventData();
  const { theme, toggleTheme } = useTheme(event?.eventId);

  const [activeTab, setActiveTab] = useState<AppTab>('schedule');
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  const [savedSessionIds, setSavedSessionIds] = useState<string[]>([]);
  const [raffleEntries, setRaffleEntries] = useState<RaffleEntry[]>([]);
  const [demoTime, setDemoTime] = useState<DemoTimeConfig>({
    enabled: false,
    time: '11:30',
  });

  // Load namespaced state once event.json is loaded
  useEffect(() => {
    if (!event) return;
    document.title = `${event.eventName} ${event.eventYear} — ${event.chapterName}`;

    setSavedSessionIds(readStorage<string[]>(getNamespacedKey(event.eventId, 'agenda'), []));
    setRaffleEntries(readStorage<RaffleEntry[]>(getNamespacedKey(event.eventId, 'raffles'), []));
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

  const handleRedeemCode = (rawCode: string): { ok: boolean; message: string } => {
    if (!event) {
      return { ok: false, message: 'Event data is still loading.' };
    }

    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, message: 'Please enter a valid raffle code.' };
    }

    const alreadyRedeemed = raffleEntries.some(
      (entry) => entry.code.toUpperCase() === normalized
    );
    if (alreadyRedeemed) {
      return { ok: false, message: `Code "${normalized}" has already been redeemed.` };
    }

    const matchedRaffle = event.raffles.find(
      (r) => r.code.toUpperCase() === normalized
    );

    const isGenericValid = /^GDG-RAFFLE-[A-Z0-9-]+$/i.test(normalized);

    if (!matchedRaffle && !isGenericValid) {
      return {
        ok: false,
        message: `Unrecognized code "${normalized}". Check event.json raffles or use GDG-RAFFLE-* format.`,
      };
    }

    const yearShort = event.eventYear.slice(-2) || '26';
    const ticketNumber = Math.floor(1000 + Math.random() * 9000);
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newEntry: RaffleEntry = {
      id: `${Date.now()}-${ticketNumber}`,
      ticketId: `#DF${yearShort}-${ticketNumber}`,
      code: normalized,
      title: matchedRaffle?.title ?? `Community Check-In (${normalized})`,
      sponsor: matchedRaffle?.sponsor ?? event.chapterName,
      prize: matchedRaffle?.prize ?? 'DevFest Swag & Prize Draw',
      scannedAt: `Today • ${timeLabel}`,
      status: matchedRaffle?.status ?? 'active',
    };

    const nextEntries = [newEntry, ...raffleEntries];
    setRaffleEntries(nextEntries);
    writeStorage(getNamespacedKey(event.eventId, 'raffles'), nextEntries);

    return {
      ok: true,
      message: `Ticket ${newEntry.ticketId} added for ${newEntry.title}!`,
    };
  };

  if (loading) {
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

  if (error || !event) {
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

  const selectedRoom = selectedSession
    ? event.rooms.find((r) => r.id === selectedSession.roomId)
    : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-on-canvas dark:text-dark-on-canvas">
      <Header
        event={event}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={theme}
        onToggleTheme={toggleTheme}
        agendaCount={savedSessionIds.length}
        demoTime={demoTime}
        onOpenInfo={() => setActiveTab('info')}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-lg md:px-gutter-xl pt-gutter-lg md:pt-gutter-xl pb-24 md:pb-12">
        {activeTab === 'schedule' && (
          <ScheduleView
            event={event}
            now={now}
            demoTime={demoTime}
            savedSessionIds={savedSessionIds}
            raffleEntries={raffleEntries}
            onToggleSave={handleToggleSave}
            onSelectSession={setSelectedSession}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'agenda' && (
          <MyAgendaView
            event={event}
            now={now}
            demoTime={demoTime}
            savedSessionIds={savedSessionIds}
            onToggleSave={handleToggleSave}
            onSelectSession={setSelectedSession}
            onBrowseSchedule={() => setActiveTab('schedule')}
          />
        )}

        {activeTab === 'raffle' && (
          <QrRaffleView
            event={event}
            entries={raffleEntries}
            onRedeemCode={handleRedeemCode}
          />
        )}

        {activeTab === 'info' && (
          <InfoView
            event={event}
            demoTime={demoTime}
            onChangeDemoTime={handleChangeDemoTime}
          />
        )}
      </main>

      <footer className="hidden md:flex items-center justify-between gap-gutter-md max-w-[1440px] w-full mx-auto px-gutter-xl py-gutter-lg border-t-[1.5px] border-light-outline-subtle dark:border-dark-outline-subtle font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant no-print">
        <span>
          {'{ '}
          {event.chapterName} • {event.eventName} {event.eventYear}
          {' }'}
        </span>
        <button
          type="button"
          onClick={() =>
            handleChangeDemoTime({ ...demoTime, enabled: !demoTime.enabled })
          }
          className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
        >
          {demoTime.enabled
            ? `Demo Live Time: ON (${demoTime.time})`
            : 'Demo Live Time: OFF'}
        </button>
      </footer>

      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        agendaCount={savedSessionIds.length}
        raffleCount={raffleEntries.length}
      />

      <SessionDetailModal
        session={selectedSession}
        room={selectedRoom}
        isLive={
          selectedSession
            ? isSessionLive(selectedSession, event.date, now, demoTime)
            : false
        }
        isSaved={
          selectedSession ? savedSessionIds.includes(selectedSession.id) : false
        }
        onClose={() => setSelectedSession(null)}
        onToggleSave={handleToggleSave}
      />
    </div>
  );
}

export default App;

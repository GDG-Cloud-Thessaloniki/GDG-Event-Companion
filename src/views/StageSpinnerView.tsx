import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EventData, getEventActivities } from '../types/event';
import { ThemeMode } from '../hooks/useTheme';
import {
  EMPTY_POOL,
  exportWinnersCsv,
  loadPoolState,
  Participant,
  PoolState,
  savePoolState,
} from '../utils/spinnerPool';

interface StageSpinnerViewProps {
  event: EventData;
  activityId: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectActivity: (activityId: string) => void;
}

const CONFETTI_COLORS = ['#4285F4', '#34A853', '#F9AB00', '#EA4335'];

export function StageSpinnerView({
  event,
  activityId,
  theme,
  onToggleTheme,
  onSelectActivity,
}: StageSpinnerViewProps) {
  const activities = useMemo(() => getEventActivities(event), [event]);
  const activeActivity = useMemo(
    () => activities.find((a) => a.id === activityId) ?? activities[0],
    [activities, activityId]
  );

  const resolvedId = activeActivity?.id ?? activityId;

  const [poolState, setPoolState] = useState<PoolState>(() =>
    loadPoolState(event.eventId, resolvedId)
  );
  const [showEmails, setShowEmails] = useState<boolean>(false);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [displayCandidate, setDisplayCandidate] = useState<Participant | null>(null);
  const [lastWinner, setLastWinner] = useState<Participant | null>(null);
  const [confettiPieces, setConfettiPieces] = useState<
    { id: number; left: number; color: string; delay: number; size: number }[]
  >([]);

  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const loaded = loadPoolState(event.eventId, resolvedId);
    setPoolState(loaded);
    setLastWinner(loaded.winners[0] ?? null);
    setDisplayCandidate(loaded.winners[0] ?? null);
    setConfettiPieces([]);
  }, [event.eventId, resolvedId]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  const persistPool = useCallback(
    (next: PoolState) => {
      setPoolState(next);
      savePoolState(event.eventId, resolvedId, next);
    },
    [event.eventId, resolvedId]
  );

  const triggerConfetti = useCallback(() => {
    const pieces = Array.from({ length: 48 }, (_, idx) => ({
      id: Date.now() + idx,
      left: Math.random() * 100,
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      delay: Math.random() * 0.4,
      size: 10 + Math.floor(Math.random() * 8),
    }));
    setConfettiPieces(pieces);
    window.setTimeout(() => setConfettiPieces([]), 2800);
  }, []);

  const runSpinOnPool = useCallback(
    (currentState: PoolState) => {
      if (currentState.pool.length === 0 || isSpinning) return;

      setIsSpinning(true);
      setConfettiPieces([]);

      const winnerIdx = Math.floor(Math.random() * currentState.pool.length);
      const chosen = currentState.pool[winnerIdx];
      const totalSteps = 28;
      let step = 0;

      const tick = () => {
        step += 1;
        if (step < totalSteps) {
          const randIdx = Math.floor(Math.random() * currentState.pool.length);
          setDisplayCandidate(currentState.pool[randIdx]);
          const progress = step / totalSteps;
          const delayMs = 40 + Math.round(progress * progress * 240);
          spinTimerRef.current = window.setTimeout(tick, delayMs);
        } else {
          setDisplayCandidate(chosen);
          setLastWinner(chosen);
          setIsSpinning(false);
          triggerConfetti();

          const nextPool = currentState.pool.filter((_, idx) => idx !== winnerIdx);
          persistPool({
            ...currentState,
            pool: nextPool,
            winners: [chosen, ...currentState.winners],
          });
        }
      };

      tick();
    },
    [isSpinning, persistPool, triggerConfetti]
  );

  // Spacebar shortcut to SPIN
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON') {
        return;
      }
      e.preventDefault();
      runSpinOnPool(poolState);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [poolState, runSpinOnPool]);

  const handleAbsentAndRespin = () => {
    if (!lastWinner || isSpinning) return;
    const updatedWinners = poolState.winners.filter(
      (w) => !(w.name === lastWinner.name && w.email === lastWinner.email)
    );
    const updatedState: PoolState = {
      ...poolState,
      winners: updatedWinners,
      absent: [lastWinner, ...poolState.absent],
    };
    persistPool(updatedState);
    setLastWinner(null);
    if (updatedState.pool.length > 0) {
      runSpinOnPool(updatedState);
    } else {
      setDisplayCandidate(null);
    }
  };

  const handleResetPool = () => {
    if (isSpinning) return;
    const next: PoolState =
      poolState.initialPool.length > 0
        ? {
            ...poolState,
            pool: [...poolState.initialPool],
            winners: [],
            absent: [],
          }
        : EMPTY_POOL;
    persistPool(next);
    setLastWinner(null);
    setDisplayCandidate(null);
  };

  const brandLogo = event.chapter?.logoUrl || event.logoUrl;

  return (
    <div className="min-h-screen flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-on-canvas dark:text-dark-on-canvas">
      {/* Projector Top Bar */}
      <header className="border-b-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md flex-wrap">
        <div className="flex items-center gap-gutter-sm min-w-0">
          {brandLogo && (
            <img
              src={brandLogo}
              alt={event.chapterName}
              className="max-h-9 w-auto object-contain rounded-sm shrink-0"
            />
          )}
          <span className="font-display text-title-md truncate">
            {event.chapterName} • {event.eventName} {event.eventYear}
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm flex-wrap">
          <select
            aria-label="Select raffle or quiz"
            value={resolvedId}
            onChange={(e) => onSelectActivity(e.target.value)}
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-lg py-gutter-xs font-label text-label-sm max-w-[260px]"
          >
            {activities.map((act) => (
              <option key={act.id} value={act.id}>
                [{act.type.toUpperCase()}] {act.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowEmails((v) => !v)}
            aria-pressed={showEmails}
            className={`inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-sm ${
              showEmails
                ? 'bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break'
                : 'bg-light-surface-container dark:bg-dark-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {showEmails ? 'visibility' : 'visibility_off'}
            </span>
            <span>{showEmails ? 'Emails Visible' : 'Emails Hidden'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[18px]">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Projector Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-gutter-lg md:p-gutter-xl grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-gutter-xl items-stretch">
        {/* Stage Draw Area */}
        <section className="relative overflow-hidden rounded-xl border-[2px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xl shadow-[4px_4px_0px_#1E1E1E] dark:shadow-none flex flex-col items-center justify-center text-center gap-gutter-xl">
          {confettiPieces.length > 0 && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
              {confettiPieces.map((piece) => (
                <span
                  key={piece.id}
                  style={{
                    left: `${piece.left}%`,
                    backgroundColor: piece.color,
                    width: `${piece.size}px`,
                    height: `${piece.size}px`,
                    animationDelay: `${piece.delay}s`,
                  }}
                  className="absolute -top-4 rounded-sm animate-bounce"
                />
              ))}
            </div>
          )}

          {activeActivity && (
            <div className="flex flex-col items-center gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm flex-wrap justify-center">
                <span
                  className={`font-mono text-mono-sm px-gutter-md py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline ${
                    activeActivity.type === 'quiz'
                      ? 'bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main'
                      : 'bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle'
                  }`}
                >
                  {activeActivity.type.toUpperCase()}
                </span>
                <span className="font-mono text-mono-sm px-gutter-md py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break">
                  {activeActivity.sponsor}
                </span>
              </div>

              <h1 className="font-display text-headline-lg-mobile md:text-display-lg text-balance">
                {activeActivity.title}
              </h1>
              <p className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Prize: {activeActivity.prize}
              </p>
            </div>
          )}

          <span className="font-mono text-mono-md px-gutter-lg py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop tabular-nums">
            {poolState.pool.length} Eligible Participants in Pool
          </span>

          {/* Winner Reveal Box */}
          <div className="w-full max-w-2xl min-h-[180px] rounded-xl border-[2px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container p-gutter-xl flex flex-col items-center justify-center gap-gutter-sm">
            {displayCandidate ? (
              <>
                <span className="font-display text-display-lg-mobile md:text-[48px] md:leading-[54px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
                  {displayCandidate.name}
                </span>
                {showEmails && displayCandidate.email && (
                  <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {displayCandidate.email}
                  </span>
                )}
              </>
            ) : (
              <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {poolState.pool.length > 0
                  ? 'Press SPIN or Spacebar to draw a winner!'
                  : 'No eligible participants in pool. Import a CSV in #/organizer.'}
              </span>
            )}
          </div>

          <div className="flex items-center justify-center gap-gutter-md flex-wrap">
            <button
              type="button"
              disabled={isSpinning || poolState.pool.length === 0}
              onClick={() => runSpinOnPool(poolState)}
              className="px-12 py-gutter-md rounded-full border-[2px] border-light-outline dark:border-dark-outline bg-google-blue text-white font-display text-headline-lg shadow-[3px_3px_0px_#1E1E1E] dark:shadow-none disabled:opacity-40 hover:opacity-95 transition-opacity"
            >
              {isSpinning ? 'SPINNING...' : 'SPIN'}
            </button>

            {lastWinner && !isSpinning && (
              <button
                type="button"
                onClick={handleAbsentAndRespin}
                className="px-gutter-xl py-gutter-md rounded-full border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle font-label text-label-lg"
              >
                Absent / Re-spin
              </button>
            )}
          </div>

          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Tip: Press Spacebar to SPIN
          </span>
        </section>

        {/* Winners Sidebar */}
        <aside className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-md">
                Winners ({poolState.winners.length})
              </h2>
              {poolState.absent.length > 0 && (
                <span className="font-mono text-mono-sm text-google-red tabular-nums">
                  Absent: {poolState.absent.length}
                </span>
              )}
            </div>

            {poolState.winners.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Winners will appear here as they are drawn.
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-sm max-h-[460px] overflow-y-auto pr-1">
                {poolState.winners.map((winner, idx) => (
                  <div
                    key={`${winner.email}-${idx}`}
                    className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-title text-title-md truncate">{winner.name}</div>
                      {showEmails && winner.email && (
                        <div className="font-mono text-mono-sm truncate">
                          {winner.email}
                        </div>
                      )}
                    </div>
                    <span className="material-symbols-outlined text-[20px] shrink-0">
                      emoji_events
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-subtle dark:border-dark-outline-subtle">
            <button
              type="button"
              disabled={poolState.winners.length === 0}
              onClick={() => exportWinnersCsv(activeActivity, poolState.winners)}
              className="w-full py-gutter-sm px-gutter-lg rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary disabled:opacity-40 font-label text-label-sm"
            >
              Export Winners (.csv)
            </button>
            <button
              type="button"
              disabled={poolState.initialPool.length === 0 || isSpinning}
              onClick={handleResetPool}
              className="w-full py-gutter-sm px-gutter-lg rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container disabled:opacity-40 font-label text-label-sm"
            >
              Reset Pool
            </button>
          </div>
        </aside>
      </main>
    </div>
  );
}

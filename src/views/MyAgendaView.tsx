import { useMemo } from 'react';
import { DemoTimeConfig, EventData, Room, Session } from '../types/event';
import {
  detectAgendaConflicts,
  formatDuration,
  getSessionStatus,
  parseTimeToMinutes,
} from '../utils/time';
import { downloadIcsFile } from '../utils/ics';
import { SessionCard } from '../components/SessionCard';

interface MyAgendaViewProps {
  event: EventData;
  now: Date;
  demoTime: DemoTimeConfig;
  savedSessionIds: string[];
  onToggleSave: (sessionId: string) => void;
  onSelectSession: (session: Session) => void;
  onBrowseSchedule: () => void;
}

export function MyAgendaView({
  event,
  now,
  demoTime,
  savedSessionIds,
  onToggleSave,
  onSelectSession,
  onBrowseSchedule,
}: MyAgendaViewProps) {
  const roomMap = useMemo(
    () => new Map<string, Room>(event.rooms.map((r) => [r.id, r])),
    [event.rooms]
  );

  const savedSessions = useMemo(() => {
    return event.sessions
      .filter((s) => savedSessionIds.includes(s.id))
      .sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));
  }, [event.sessions, savedSessionIds]);

  const totalMinutes = useMemo(
    () => savedSessions.reduce((acc, s) => acc + s.durationMinutes, 0),
    [savedSessions]
  );

  const conflicts = useMemo(() => detectAgendaConflicts(savedSessions), [savedSessions]);

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-gutter-lg">
      {/* Header Summary Card */}
      <section
        aria-label="Watch time summary"
        className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-gutter-md flex-wrap">
          <div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              // PERSONAL TRACKER
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-gutter-xs">
              My Agenda
            </h1>
          </div>
          <span className="font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main tabular-nums">
            {savedSessions.length} {savedSessions.length === 1 ? 'Session' : 'Sessions'}
          </span>
        </div>

        <div className="p-gutter-md rounded-md border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[20px]">schedule</span>
            <span className="font-label text-label-lg tabular-nums">
              {savedSessions.length} {savedSessions.length === 1 ? 'Session' : 'Sessions'} •{' '}
              {formatDuration(totalMinutes)} Watch Time
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={savedSessions.length === 0}
          onClick={() => downloadIcsFile(event, savedSessions)}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change ease-state-change font-label text-label-lg"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            ios_share
          </span>
          <span>Export Calendar (.ics)</span>
        </button>
      </section>

      {/* Conflict Banner */}
      {conflicts.messages.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle px-gutter-lg py-gutter-md flex items-start gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-[20px] text-google-red shrink-0 mt-0.5">
            warning
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-lg">Time Conflict Detected</span>
            <p className="font-body text-body-sm">
              {conflicts.messages.join(' ')}
            </p>
          </div>
        </div>
      )}

      {/* Personal Timeline or Empty State */}
      {savedSessions.length === 0 ? (
        <section className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
          <div className="w-20 h-20 rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break flex items-center justify-center">
            <span className="font-display text-display-lg-mobile">{'{ }'}</span>
          </div>
          <h2 className="font-headline text-headline-lg-mobile">Your Agenda Array is Empty</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Favourite sessions from the main schedule to build your personal lineup, detect time conflicts, and track your total watch time.
          </p>
          <button
            type="button"
            onClick={onBrowseSchedule}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none font-label text-label-lg"
          >
            Browse Schedule
          </button>
        </section>
      ) : (
        <section aria-label="Bookmarked sessions" className="flex flex-col gap-gutter-md">
          {savedSessions.map((session) => {
            const st = getSessionStatus(
              session,
              event.date,
              now,
              demoTime,
              event.timezone || 'Europe/Athens'
            );
            return (
              <SessionCard
                key={session.id}
                session={session}
                room={roomMap.get(session.roomId)}
                isLive={st.status === 'live'}
                timeStatus={st.status}
                remainingMinutes={st.remainingMinutes}
                progressPercent={st.progressPercent}
                isSaved={true}
                hasConflict={conflicts.conflictingIds.has(session.id)}
                onToggleSave={onToggleSave}
                onSelect={onSelectSession}
                showRoomBadge={event.rooms.length > 1}
              />
            );
          })}
        </section>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  AppTab,
  DemoTimeConfig,
  EventData,
  getSessionTypes,
  ParticipationEntry,
  Room,
  Session,
} from '../types/event';
import {
  detectAgendaConflicts,
  formatDuration,
  formatEventDateLabel,
  getSessionStatus,
  parseTimeToMinutes,
  SessionStatusInfo,
} from '../utils/time';
import { SessionCard } from '../components/SessionCard';

interface ScheduleViewProps {
  event: EventData;
  now: Date;
  demoTime: DemoTimeConfig;
  savedSessionIds: string[];
  raffleEntries: ParticipationEntry[];
  onToggleSave: (sessionId: string) => void;
  onSelectSession: (session: Session) => void;
  onNavigateTab: (tab: AppTab) => void;
}

type TypeFilter = 'all' | 'live' | 'talk' | 'workshop' | 'keynote' | 'break' | 'raffle';

const CATEGORY_PILLS: { id: Exclude<TypeFilter, 'all' | 'live'>; label: string }[] = [
  { id: 'talk', label: 'Talks' },
  { id: 'workshop', label: 'Workshops' },
  { id: 'keynote', label: 'Keynotes' },
  { id: 'break', label: 'Breaks' },
  { id: 'raffle', label: 'Raffles' },
];

function getRoomHeaderTone(colorToken?: string): string {
  switch (colorToken) {
    case 'workshop':
      return 'bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop';
    case 'break':
      return 'bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break';
    case 'raffle':
      return 'bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle';
    default:
      return 'bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main';
  }
}

function matchesTypeFilter(
  session: Session,
  filter: TypeFilter,
  isLive: boolean
): boolean {
  if (filter === 'all') return true;
  if (filter === 'live') return isLive;
  return getSessionTypes(session).includes(filter);
}

export function ScheduleView({
  event,
  now,
  demoTime,
  savedSessionIds,
  raffleEntries,
  onToggleSave,
  onSelectSession,
  onNavigateTab,
}: ScheduleViewProps) {
  const [selectedRoom, setSelectedRoom] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const isMultiRoom = event.rooms.length > 1;
  const timezone = event.timezone || 'Europe/Athens';

  const roomMap = useMemo(
    () => new Map<string, Room>(event.rooms.map((r) => [r.id, r])),
    [event.rooms]
  );

  const sortedSessions = useMemo(
    () =>
      [...event.sessions].sort(
        (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
      ),
    [event.sessions]
  );

  const sessionStatuses = useMemo(() => {
    const map = new Map<string, SessionStatusInfo>();
    for (const s of sortedSessions) {
      map.set(s.id, getSessionStatus(s, event.date, now, demoTime, timezone));
    }
    return map;
  }, [sortedSessions, event.date, now, demoTime, timezone]);

  const liveCount = useMemo(() => {
    let count = 0;
    sessionStatuses.forEach((st) => {
      if (st.status === 'live') count += 1;
    });
    return count;
  }, [sessionStatuses]);

  const filteredSessions = useMemo(() => {
    return sortedSessions.filter((session) => {
      if (isMultiRoom && selectedRoom !== 'all' && session.roomId !== selectedRoom) {
        return false;
      }
      const isLive = sessionStatuses.get(session.id)?.status === 'live';
      return matchesTypeFilter(session, typeFilter, isLive);
    });
  }, [sortedSessions, isMultiRoom, selectedRoom, typeFilter, sessionStatuses]);

  const savedSessions = useMemo(
    () => sortedSessions.filter((s) => savedSessionIds.includes(s.id)),
    [sortedSessions, savedSessionIds]
  );

  const totalWatchMinutes = useMemo(
    () => savedSessions.reduce((acc, s) => acc + s.durationMinutes, 0),
    [savedSessions]
  );

  const conflicts = useMemo(() => detectAgendaConflicts(savedSessions), [savedSessions]);

  const handleJumpToLive = () => {
    const liveEl = document.querySelector<HTMLElement>('[data-session-live="true"]');
    if (liveEl) {
      liveEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const availableTypePills = useMemo(() => {
    const presentTypes = new Set<string>();
    for (const s of event.sessions) {
      for (const t of getSessionTypes(s)) {
        presentTypes.add(t);
      }
    }
    const pills: { id: TypeFilter; label: string; dot?: boolean }[] = [
      { id: 'all', label: 'All Types' },
    ];
    if (liveCount > 0) {
      pills.push({ id: 'live', label: 'Live Now', dot: true });
    }
    for (const cat of CATEGORY_PILLS) {
      if (presentTypes.has(cat.id)) {
        pills.push(cat);
      }
    }
    return pills;
  }, [event.sessions, liveCount]);

  const desktopGridCols =
    event.rooms.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3';

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Title & Code Glyph Accent */}
      <section className="flex items-center justify-between gap-gutter-sm flex-wrap">
        <div>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {formatEventDateLabel(event.date)}
            {!isMultiRoom && event.rooms[0] ? ` • ${event.rooms[0].name}` : ''}
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-display-lg text-light-on-canvas dark:text-dark-on-canvas mt-gutter-xs">
            Conference Schedule
          </h1>
        </div>
        <div className="flex items-center gap-gutter-sm flex-wrap">
          {liveCount > 0 && (
            <button
              type="button"
              onClick={handleJumpToLive}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-google-blue bg-google-blue text-white font-label text-label-sm shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none hover:opacity-95 transition-opacity"
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
              <span>Jump to Live ({liveCount})</span>
            </button>
          )}
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            &lt;{event.rooms.length} {event.rooms.length === 1 ? 'track' : 'tracks'} /&gt;
          </span>
        </div>
      </section>

      {/* Filters */}
      <section aria-label="Schedule filters" className="flex flex-col gap-gutter-sm">
        {isMultiRoom && (
          <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-gutter-xs">
            <button
              type="button"
              onClick={() => setSelectedRoom('all')}
              aria-pressed={selectedRoom === 'all'}
              className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline whitespace-nowrap transition-colors duration-state-change ease-state-change font-label text-label-sm ${
                selectedRoom === 'all'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              All Rooms
            </button>
            {event.rooms.map((room) => {
              const active = selectedRoom === room.id;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setSelectedRoom(room.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline whitespace-nowrap transition-colors duration-state-change ease-state-change font-label text-label-sm ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {room.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Quick Type Chips (Dynamic) */}
        <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar">
          {availableTypePills.map((chip) => {
            const active = typeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setTypeFilter(chip.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline whitespace-nowrap transition-colors duration-state-change ease-state-change font-label text-label-sm ${
                  chip.id === 'live'
                    ? active
                      ? 'bg-google-blue text-white border-google-blue'
                      : 'bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main'
                    : active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {chip.dot && (
                  <span
                    className={`w-2 h-2 rounded-full ${active ? 'bg-white' : 'bg-google-blue'}`}
                    aria-hidden="true"
                  />
                )}
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Layout: Desktop Multi-Track + Side Panel, Mobile Single Column */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-gutter-xl items-start">
        <div>
          {filteredSessions.length === 0 ? (
            <div className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
              <div className="w-16 h-16 rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break flex items-center justify-center">
                <span className="font-display text-headline-lg">{'{ }'}</span>
              </div>
              <h2 className="font-headline text-headline-lg-mobile">No Matching Sessions</h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
                {typeFilter === 'live'
                  ? 'No sessions are currently live right now. Check back during event hours!'
                  : 'Try clearing your room or type filters to view the full conference schedule.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedRoom('all');
                  setTypeFilter('all');
                }}
                className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
              >
                Reset Filters
              </button>
            </div>
          ) : isMultiRoom && selectedRoom === 'all' ? (
            <>
              {/* Mobile/Small Tablet: Unified chronological timeline */}
              <div className="flex flex-col gap-gutter-md md:hidden">
                {filteredSessions.map((session) => {
                  const st = sessionStatuses.get(session.id);
                  return (
                    <SessionCard
                      key={session.id}
                      session={session}
                      room={roomMap.get(session.roomId)}
                      isLive={st?.status === 'live'}
                      timeStatus={st?.status}
                      remainingMinutes={st?.remainingMinutes}
                      progressPercent={st?.progressPercent}
                      isSaved={savedSessionIds.includes(session.id)}
                      onToggleSave={onToggleSave}
                      onSelect={onSelectSession}
                    />
                  );
                })}
              </div>

              {/* Desktop: Side-by-side multi-track columns */}
              <div className={`hidden md:grid ${desktopGridCols} gap-gutter-lg items-start`}>
                {event.rooms.map((room) => {
                  const roomSessions = filteredSessions.filter(
                    (s) => s.roomId === room.id
                  );
                  return (
                    <div key={room.id} className="flex flex-col gap-gutter-md min-w-0">
                      <div
                        className={`px-gutter-lg py-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline flex items-center justify-between gap-gutter-sm ${getRoomHeaderTone(
                          room.colorToken
                        )}`}
                      >
                        <h2 className="font-title text-title-md truncate">{room.name}</h2>
                        <span className="font-mono text-mono-sm shrink-0">
                          {room.shortCode}
                        </span>
                      </div>

                      {roomSessions.length === 0 ? (
                        <div className="rounded-lg border-[1.5px] border-dashed border-light-outline-subtle dark:border-dark-outline p-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          No matching sessions in this room
                        </div>
                      ) : (
                        roomSessions.map((session) => {
                          const st = sessionStatuses.get(session.id);
                          return (
                            <SessionCard
                              key={session.id}
                              session={session}
                              room={room}
                              isLive={st?.status === 'live'}
                              timeStatus={st?.status}
                              remainingMinutes={st?.remainingMinutes}
                              progressPercent={st?.progressPercent}
                              isSaved={savedSessionIds.includes(session.id)}
                              onToggleSave={onToggleSave}
                              onSelect={onSelectSession}
                              showRoomBadge={false}
                            />
                          );
                        })
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* Single-room or single-selected-room view */
            <div className="flex flex-col gap-gutter-md">
              {filteredSessions.map((session) => {
                const st = sessionStatuses.get(session.id);
                return (
                  <SessionCard
                    key={session.id}
                    session={session}
                    room={roomMap.get(session.roomId)}
                    isLive={st?.status === 'live'}
                    timeStatus={st?.status}
                    remainingMinutes={st?.remainingMinutes}
                    progressPercent={st?.progressPercent}
                    isSaved={savedSessionIds.includes(session.id)}
                    onToggleSave={onToggleSave}
                    onSelect={onSelectSession}
                    showRoomBadge={isMultiRoom}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Quick-Access Side Panel */}
        <aside className="hidden lg:flex flex-col gap-gutter-lg sticky top-20">
          <div className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  // MY AGENDA
                </span>
                <h2 className="font-title text-title-md mt-0.5">Personal Lineup</h2>
              </div>
              <span className="font-mono text-mono-sm px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop tabular-nums">
                {savedSessions.length} Saved
              </span>
            </div>

            <div className="p-gutter-md rounded-md border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Watch Time
              </span>
              <span className="font-mono text-mono-md tabular-nums">
                {formatDuration(totalWatchMinutes)}
              </span>
            </div>

            {conflicts.messages.length > 0 && (
              <div className="p-gutter-sm rounded-md border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle font-label text-label-sm flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-[16px] text-google-red shrink-0">
                  warning
                </span>
                <span>{conflicts.conflictingIds.size} overlapping sessions</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigateTab('agenda')}
              className="w-full py-gutter-sm px-gutter-lg rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Open My Agenda
            </button>
          </div>

          <div className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  // QUIZZES &amp; RAFFLES
                </span>
                <h2 className="font-title text-title-md mt-0.5">Engage</h2>
              </div>
              <span className="font-mono text-mono-sm px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle tabular-nums">
                {raffleEntries.length} Entries
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Scan booth QR codes for quizzes and sponsor raffles.
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab('engage')}
              className="w-full py-gutter-sm px-gutter-lg rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-track-raffle dark:hover:bg-dark-track-raffle font-label text-label-lg transition-colors duration-state-change"
            >
              Open Engage
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

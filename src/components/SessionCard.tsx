import { getSessionTypes, Room, Session, SessionType } from '../types/event';
import { SessionTimeStatus } from '../utils/time';
import { SpeakerAvatar } from './SpeakerAvatar';

interface SessionCardProps {
  session: Session;
  room?: Room;
  isLive: boolean;
  timeStatus?: SessionTimeStatus;
  remainingMinutes?: number;
  progressPercent?: number;
  isSaved: boolean;
  hasConflict?: boolean;
  onToggleSave: (sessionId: string) => void;
  onSelect: (session: Session) => void;
  showRoomBadge?: boolean;
}

function getRoomBadgeStyle(colorToken?: string): string {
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

function getTypeLabel(type?: SessionType): string {
  switch (type) {
    case 'keynote':
      return 'Keynote';
    case 'workshop':
      return 'Workshop';
    case 'raffle':
      return 'Raffle';
    case 'break':
      return 'Break';
    case 'talk':
      return 'Talk';
    default:
      return 'Session';
  }
}

function getBreakIcon(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('pizza') || lower.includes('beer') || lower.includes('lunch')) {
    return 'local_pizza';
  }
  return 'coffee';
}

export function SessionCard({
  session,
  room,
  isLive,
  timeStatus,
  remainingMinutes = 0,
  progressPercent = 0,
  isSaved,
  hasConflict = false,
  onToggleSave,
  onSelect,
  showRoomBadge = true,
}: SessionCardProps) {
  const effectiveStatus: SessionTimeStatus = timeStatus ?? (isLive ? 'live' : 'upcoming');
  const isNowLive = effectiveStatus === 'live';
  const isPast = effectiveStatus === 'past';
  const types = getSessionTypes(session);
  const isBreak = types.includes('break');

  if (isBreak) {
    return (
      <article
        onClick={() => onSelect(session)}
        data-session-live={isNowLive ? 'true' : undefined}
        className={`rounded-lg ${
          isNowLive
            ? 'border-[2.5px] border-google-blue shadow-[3px_3px_0px_#4285F4] dark:shadow-[0_0_16px_rgba(66,133,244,0.35)]'
            : 'border-[1.5px] border-light-outline dark:border-dark-outline'
        } ${
          isPast ? 'opacity-75' : ''
        } bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break p-gutter-lg flex flex-col gap-gutter-sm cursor-pointer hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change`}
      >
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <div className="w-10 h-10 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">
                {getBreakIcon(session.title)}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <div className="flex items-center gap-gutter-sm flex-wrap">
                {isNowLive && (
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-google-blue text-white font-label text-label-sm">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
                    LIVE NOW
                  </span>
                )}
                {isPast && (
                  <span className="font-mono text-mono-sm px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Completed
                  </span>
                )}
                <span className="font-mono text-mono-sm tabular-nums">
                  {session.startTime} - {session.endTime}
                </span>
                {types.includes('raffle') && (
                  <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle">
                    Raffle Draw
                  </span>
                )}
              </div>
              <h2 className="font-title text-title-md text-balance">{session.title}</h2>
              {session.tags.length > 0 && (
                <span className="font-body text-body-sm opacity-90 truncate">
                  {session.tags.join(' • ')}
                </span>
              )}
            </div>
          </div>
        </div>

        {isNowLive && (
          <div className="flex flex-col gap-1 pt-1">
            <div className="flex items-center justify-between font-mono text-mono-sm tabular-nums">
              <span>In progress</span>
              <span>{remainingMinutes} min left</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-light-surface/70 dark:bg-dark-surface/70 overflow-hidden border border-light-outline/30">
              <div
                className="h-full bg-google-blue transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </article>
    );
  }

  const borderClass = hasConflict
    ? 'border-[1.5px] border-google-red'
    : isNowLive
    ? 'border-[2.5px] border-google-blue'
    : 'border-[1.5px] border-light-outline dark:border-dark-outline';

  const bgClass = isNowLive
    ? 'bg-light-track-main/60 dark:bg-google-blue/15'
    : 'bg-light-surface dark:bg-dark-surface';

  const shadowClass = isNowLive
    ? 'shadow-[3px_3px_0px_#4285F4] dark:shadow-[0_0_16px_rgba(66,133,244,0.35)]'
    : '';

  return (
    <article
      onClick={() => onSelect(session)}
      data-session-live={isNowLive ? 'true' : undefined}
      className={`rounded-lg ${borderClass} ${bgClass} ${shadowClass} ${
        isPast ? 'opacity-75' : ''
      } p-gutter-lg flex flex-col gap-gutter-md cursor-pointer hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change`}
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <div className="flex items-center gap-gutter-sm flex-wrap">
            {isNowLive && (
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-google-blue text-white font-label text-label-sm">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
                LIVE NOW
              </span>
            )}

            <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {session.startTime} - {session.endTime}
            </span>

            {isPast && (
              <span className="font-mono text-mono-sm px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline-subtle dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Completed
              </span>
            )}

            {hasConflict && (
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle">
                Conflict
              </span>
            )}

            {types.includes('keynote') && (
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break">
                Keynote
              </span>
            )}

            {types.includes('raffle') && (
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle">
                Raffle Draw
              </span>
            )}

            {types.includes('workshop') && (
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop">
                {session.durationMinutes}m Lab
              </span>
            )}
          </div>

          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface text-balance">
            {session.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(session.id);
          }}
          aria-label={isSaved ? 'Remove from My Agenda' : 'Add to My Agenda'}
          aria-pressed={isSaved}
          className={`inline-flex items-center justify-center w-9 h-9 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change ease-state-change shrink-0 ${
            isSaved
              ? 'text-google-red'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[20px] ${
              isSaved ? 'material-symbols-filled' : ''
            }`}
          >
            favorite
          </span>
        </button>
      </header>

      {isNowLive && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between font-mono text-mono-sm text-google-blue dark:text-light-track-main tabular-nums">
            <span>Happening now</span>
            <span>{remainingMinutes} min left</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-light-surface dark:bg-dark-surface overflow-hidden border border-google-blue/40">
            <div
              className="h-full bg-google-blue transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-gutter-md flex-wrap">
        {session.speakers.length > 0 ? (
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="flex -space-x-2 shrink-0">
              {session.speakers.slice(0, 3).map((speaker) => (
                <SpeakerAvatar key={speaker.name} speaker={speaker} />
              ))}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                {session.speakers.map((s) => s.name).join(', ')}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {session.speakers.length === 1
                  ? `${session.speakers[0].role}${
                      session.speakers[0].company ? ` • ${session.speakers[0].company}` : ''
                    }`
                  : `${session.speakers.length} Speakers • ${getTypeLabel(types[0])}`}
              </span>
            </div>
          </div>
        ) : (
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {getTypeLabel(types[0])}
          </span>
        )}

        {showRoomBadge && room && (
          <span
            className={`font-label text-label-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline whitespace-nowrap ${getRoomBadgeStyle(
              room.colorToken
            )}`}
          >
            {room.shortCode || room.name}
          </span>
        )}
      </div>
    </article>
  );
}

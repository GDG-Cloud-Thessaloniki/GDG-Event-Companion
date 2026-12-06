import { Room, Session } from '../types/event';
import { SpeakerAvatar } from './SpeakerAvatar';

interface SessionCardProps {
  session: Session;
  room?: Room;
  isLive: boolean;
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

function getTypeLabel(type: Session['type']): string {
  switch (type) {
    case 'keynote':
      return 'Keynote';
    case 'workshop':
      return 'Workshop';
    case 'raffle':
      return 'Raffle';
    case 'break':
      return 'Break';
    default:
      return 'Talk';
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
  isSaved,
  hasConflict = false,
  onToggleSave,
  onSelect,
  showRoomBadge = true,
}: SessionCardProps) {
  if (session.type === 'break') {
    return (
      <article
        onClick={() => onSelect(session)}
        className={`rounded-lg border-[1.5px] ${
          isLive
            ? 'border-google-red shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none'
            : 'border-light-outline dark:border-dark-outline'
        } bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break p-gutter-lg flex items-center justify-between gap-gutter-md cursor-pointer hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change`}
      >
        <div className="flex items-center gap-gutter-md min-w-0">
          <div className="w-10 h-10 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">
              {getBreakIcon(session.title)}
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <span className="font-mono text-mono-sm tabular-nums">
                {session.startTime} - {session.endTime}
              </span>
              {isLive && (
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle font-label text-label-sm">
                  <span className="w-2 h-2 rounded-full bg-google-red animate-pulse" aria-hidden="true" />
                  LIVE NOW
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
      </article>
    );
  }

  const borderClass = hasConflict
    ? 'border-google-red'
    : 'border-light-outline dark:border-dark-outline';

  const shadowClass = isLive ? 'shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none' : '';

  return (
    <article
      onClick={() => onSelect(session)}
      className={`rounded-lg border-[1.5px] ${borderClass} bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md cursor-pointer hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change ${shadowClass}`}
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <div className="flex items-center gap-gutter-sm flex-wrap">
            <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {session.startTime} - {session.endTime}
            </span>

            {isLive && (
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle font-label text-label-sm">
                <span className="w-2 h-2 rounded-full bg-google-red animate-pulse" aria-hidden="true" />
                LIVE NOW
              </span>
            )}

            {hasConflict && (
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle">
                Conflict
              </span>
            )}

            {session.type === 'keynote' && (
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break">
                Keynote
              </span>
            )}

            {session.type === 'raffle' && (
              <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle">
                Raffle Draw
              </span>
            )}

            {session.type === 'workshop' && (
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
                  : `${session.speakers.length} Speakers • ${getTypeLabel(session.type)}`}
              </span>
            </div>
          </div>
        ) : (
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {getTypeLabel(session.type)}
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

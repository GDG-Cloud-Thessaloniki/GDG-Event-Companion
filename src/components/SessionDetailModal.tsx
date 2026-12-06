import { useEffect, useRef } from 'react';
import { Room, Session } from '../types/event';
import { formatDuration } from '../utils/time';
import { SpeakerAvatar } from './SpeakerAvatar';

interface SessionDetailModalProps {
  session: Session | null;
  room?: Room;
  isLive: boolean;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (sessionId: string) => void;
}

export function SessionDetailModal({
  session,
  room,
  isLive,
  isSaved,
  onClose,
  onToggleSave,
}: SessionDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (session && !dialog.open) {
      dialog.showModal();
    } else if (!session && dialog.open) {
      dialog.close();
    }
  }, [session]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      aria-labelledby="session-modal-title"
      className="neo-dialog w-[calc(100%-24px)] max-w-xl rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface p-0 shadow-[4px_4px_0px_#1E1E1E] dark:shadow-none m-auto"
    >
      {session && (
        <div className="p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {session.startTime} - {session.endTime}
              </span>
              <span className="font-mono text-mono-sm px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container tabular-nums">
                {formatDuration(session.durationMinutes)}
              </span>
              {room && (
                <span className="font-label text-label-sm px-gutter-md py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main">
                  {room.name}
                </span>
              )}
              {isLive && (
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle font-label text-label-sm">
                  <span className="w-2 h-2 rounded-full bg-google-red animate-pulse" aria-hidden="true" />
                  LIVE NOW
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close session details"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <h2 id="session-modal-title" className="font-headline text-headline-lg-mobile md:text-headline-lg text-balance">
            {session.title}
          </h2>

          {session.speakers.length > 0 && (
            <div className="flex flex-col gap-gutter-sm">
              {session.speakers.map((speaker) => (
                <div
                  key={speaker.name}
                  className="flex items-center gap-gutter-md p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container"
                >
                  <SpeakerAvatar speaker={speaker} sizeClass="w-10 h-10" />
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-label-lg truncate">{speaker.name}</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {speaker.role}
                      {speaker.company ? ` • ${speaker.company}` : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {session.abstract}
          </p>

          {session.tags.length > 0 && (
            <div className="flex items-center gap-gutter-sm flex-wrap">
              {session.tags.map((tag) => (
                <span
                  key={tag}
                  className="font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="pt-gutter-sm border-t border-light-outline-subtle dark:border-dark-outline-subtle flex items-center justify-end gap-gutter-sm">
            {session.type !== 'break' && (
              <button
                type="button"
                onClick={() => onToggleSave(session.id)}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                  isSaved
                    ? 'bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    isSaved ? 'material-symbols-filled text-google-red' : ''
                  }`}
                >
                  favorite
                </span>
                <span>{isSaved ? 'Remove from My Agenda' : 'Add to My Agenda'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}

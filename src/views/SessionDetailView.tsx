import { useState } from 'react';
import { getSessionTypes, Room, Session, SessionType } from '../types/event';
import { SpeakerAvatar } from '../components/SpeakerAvatar';

interface SessionDetailViewProps {
  session: Session | null;
  room?: Room;
  isLive: boolean;
  isSaved: boolean;
  onBack: () => void;
  onToggleSave: (sessionId: string) => void;
}

function getTypeLabel(type: SessionType): string {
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

export function SessionDetailView({
  session,
  room,
  isLive,
  isSaved,
  onBack,
  onToggleSave,
}: SessionDetailViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  if (!session) {
    return (
      <div className="max-w-3xl mx-auto rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        <span className="font-display text-display-lg-mobile">{'{ 404 }'}</span>
        <h1 className="font-headline text-headline-lg-mobile">Session Not Found</h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          This session ID does not exist in the current event schedule.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-gutter-xl py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
        >
          ← Back to Schedule
        </button>
      </div>
    );
  }

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: session.title,
          text: `${session.title} (${session.startTime} - ${session.endTime})`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const types = getSessionTypes(session);
  const isBreakOnly = types.includes('break') && types.length === 1;

  const paragraphs = session.abstract
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="max-w-3xl mx-auto flex flex-col gap-gutter-lg">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-lg transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>Back to Schedule</span>
        </button>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-sm transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]">share</span>
            <span>{copiedLink ? 'Link Copied!' : 'Share Session'}</span>
          </button>

          {!isBreakOnly && (
            <button
              type="button"
              onClick={() => onToggleSave(session.id)}
              aria-pressed={isSaved}
              className={`inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-sm transition-colors duration-state-change ${
                isSaved
                  ? 'bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle'
                  : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  isSaved ? 'material-symbols-filled text-google-red' : ''
                }`}
              >
                favorite
              </span>
              <span>{isSaved ? 'Saved' : 'Bookmark'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Session Header & Description Card */}
      <section className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg md:p-gutter-xl shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none flex flex-col gap-gutter-lg">
        <div className="flex items-center gap-gutter-sm flex-wrap">
          <span className="font-mono text-mono-md px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container tabular-nums">
            {session.startTime} - {session.endTime}
          </span>

          <span className="font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container tabular-nums">
            {session.durationMinutes} min
          </span>

          {room && (
            <span className="font-label text-label-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main">
              {room.name}
            </span>
          )}

          {types.map((t) => (
            <span
              key={t}
              className="font-label text-label-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break"
            >
              {getTypeLabel(t)}
            </span>
          ))}

          {isLive && (
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle font-label text-label-sm">
              <span className="w-2 h-2 rounded-full bg-google-red animate-pulse" aria-hidden="true" />
              LIVE NOW
            </span>
          )}
        </div>

        <h1 className="font-display text-headline-lg-mobile md:text-display-lg text-balance">
          {session.title}
        </h1>

        <div className="flex flex-col gap-gutter-md">
          {paragraphs.map((para, index) => (
            <p
              key={index}
              className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed"
            >
              {para}
            </p>
          ))}
        </div>

        {session.tags.length > 0 && (
          <div className="flex items-center gap-gutter-sm flex-wrap pt-gutter-sm border-t border-light-outline-subtle dark:border-dark-outline-subtle">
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
      </section>

      {/* Speaker Profile Card(s) */}
      {session.speakers.length > 0 && (
        <section aria-label="Speakers" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              // {session.speakers.length === 1 ? 'SPEAKER PROFILE' : 'SPEAKER PROFILES'}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {session.speakers.map((speaker) => {
              const socialLinks = [
                { key: 'github', label: 'GitHub', url: speaker.socials?.github },
                { key: 'linkedin', label: 'LinkedIn', url: speaker.socials?.linkedin },
                { key: 'x', label: 'X', url: speaker.socials?.x },
                { key: 'website', label: 'Website', url: speaker.socials?.website },
              ].filter((item) => Boolean(item.url));

              return (
                <div
                  key={speaker.name}
                  className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-md">
                    <SpeakerAvatar speaker={speaker} sizeClass="w-16 h-16" />
                    <div className="flex flex-col min-w-0">
                      <h2 className="font-headline text-headline-lg-mobile truncate">
                        {speaker.name}
                      </h2>
                      <p className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {speaker.role}
                        {speaker.company ? ` at ${speaker.company}` : ''}
                      </p>
                    </div>
                  </div>

                  {speaker.bio && (
                    <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                      {speaker.bio}
                    </p>
                  )}

                  {socialLinks.length > 0 && (
                    <div className="flex items-center gap-gutter-sm flex-wrap pt-gutter-xs">
                      {socialLinks.map((social) => (
                        <a
                          key={social.key}
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-track-main dark:hover:bg-dark-track-main transition-colors duration-state-change"
                        >
                          <span>{social.label}</span>
                          <span className="material-symbols-outlined text-[14px]">
                            open_in_new
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}

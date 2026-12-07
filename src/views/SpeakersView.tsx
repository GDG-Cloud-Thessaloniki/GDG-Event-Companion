import { useMemo, useState } from 'react';
import { EventData, getSessionTypes, Room, Session, Speaker } from '../types/event';
import { parseTimeToMinutes } from '../utils/time';
import { SpeakerAvatar } from '../components/SpeakerAvatar';

interface SpeakersViewProps {
  event: EventData;
  savedSessionIds: string[];
  onToggleSave: (sessionId: string) => void;
  onSelectSession: (session: Session) => void;
}

interface DirectorySpeaker {
  speaker: Speaker;
  sessions: Session[];
}

export function SpeakersView({
  event,
  savedSessionIds,
  onToggleSave,
  onSelectSession,
}: SpeakersViewProps) {
  const [query, setQuery] = useState('');

  const roomMap = useMemo(
    () => new Map<string, Room>(event.rooms.map((r) => [r.id, r])),
    [event.rooms]
  );

  const directory = useMemo<DirectorySpeaker[]>(() => {
    const byName = new Map<string, DirectorySpeaker>();

    const sortedSessions = [...event.sessions].sort(
      (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
    );

    for (const session of sortedSessions) {
      if (getSessionTypes(session).includes('break')) continue;

      for (const sp of session.speakers) {
        const trimmedName = sp.name.trim();
        if (!trimmedName) continue;
        const normalized = trimmedName.toLowerCase();
        if (normalized === 'gdg cloud thessaloniki team') continue;

        const existing = byName.get(normalized);
        if (!existing) {
          byName.set(normalized, {
            speaker: { ...sp },
            sessions: [session],
          });
        } else {
          existing.sessions.push(session);
          if (!existing.speaker.avatarUrl && sp.avatarUrl) {
            existing.speaker.avatarUrl = sp.avatarUrl;
          }
          if (!existing.speaker.bio && sp.bio) {
            existing.speaker.bio = sp.bio;
          }
          if (sp.socials) {
            existing.speaker.socials = {
              ...(existing.speaker.socials ?? {}),
              ...sp.socials,
            };
          }
        }
      }
    }

    return Array.from(byName.values());
  }, [event.sessions]);

  const filteredDirectory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return directory;
    return directory.filter(({ speaker, sessions }) => {
      if (speaker.name.toLowerCase().includes(q)) return true;
      if (speaker.company.toLowerCase().includes(q)) return true;
      if (speaker.role.toLowerCase().includes(q)) return true;
      return sessions.some((s) => s.title.toLowerCase().includes(q));
    });
  }, [directory, query]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Title & Search Bar */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            // LINEUP &amp; EXPERTS
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-display-lg text-light-on-canvas dark:text-dark-on-canvas mt-gutter-xs">
            Speakers ({filteredDirectory.length})
          </h1>
        </div>

        <div className="relative w-full md:w-80">
          <span
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search speakers by name, company, or talk title"
            placeholder="Search speaker, company, or talk..."
            className="w-full rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface pl-10 pr-gutter-lg py-gutter-sm font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-google-blue"
          />
        </div>
      </section>

      {/* Speakers Grid */}
      {filteredDirectory.length === 0 ? (
        <div className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <span className="font-display text-display-lg-mobile">{'{ }'}</span>
          <h2 className="font-headline text-headline-lg-mobile">No Matching Speakers</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Try another name, company, or talk keyword.
          </p>
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredDirectory.map(({ speaker, sessions }) => {
            const socialLinks = [
              { key: 'linkedin', label: 'LinkedIn', icon: 'work', url: speaker.socials?.linkedin },
              { key: 'github', label: 'GitHub', icon: 'code', url: speaker.socials?.github },
              { key: 'website', label: 'Website', icon: 'language', url: speaker.socials?.website },
            ].filter((item) => Boolean(item.url && item.url.trim()));

            return (
              <article
                key={speaker.name}
                className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                {/* Top Section: Speaker Info */}
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-start gap-gutter-md">
                    <SpeakerAvatar speaker={speaker} sizeClass="w-14 h-14" />
                    <div className="flex flex-col min-w-0">
                      <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {speaker.name}
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {speaker.role}
                        {speaker.company ? ` at ${speaker.company}` : ''}
                      </p>
                    </div>
                  </div>

                  {socialLinks.length > 0 && (
                    <div className="flex items-center gap-gutter-xs flex-wrap">
                      {socialLinks.map((social) => (
                        <a
                          key={social.key}
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${speaker.name} on ${social.label}`}
                          className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-track-main dark:hover:bg-dark-track-main font-mono text-mono-sm transition-colors duration-state-change"
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {social.icon}
                          </span>
                          <span>{social.label}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Section: Talk / Session Box(es) */}
                <div className="flex flex-col gap-gutter-xs">
                  {sessions.map((session) => {
                    const room = roomMap.get(session.roomId);
                    const isSaved = savedSessionIds.includes(session.id);

                    return (
                      <div
                        key={session.id}
                        className="rounded-md border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-xs"
                      >
                        <div className="flex items-center gap-gutter-xs flex-wrap font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          <span>
                            {session.startTime} - {session.endTime}
                          </span>
                          {room && (
                            <>
                              <span aria-hidden="true">•</span>
                              <span className="truncate">{room.name}</span>
                            </>
                          )}
                        </div>

                        <div className="flex items-start justify-between gap-gutter-sm">
                          <button
                            type="button"
                            onClick={() => onSelectSession(session)}
                            className="text-left font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:text-google-blue dark:hover:text-light-track-main transition-colors leading-snug"
                          >
                            {session.title}
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleSave(session.id)}
                            aria-label={
                              isSaved ? 'Remove from My Agenda' : 'Add to My Agenda'
                            }
                            aria-pressed={isSaved}
                            className={`inline-flex items-center justify-center w-8 h-8 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-track-raffle dark:hover:bg-dark-track-raffle transition-colors shrink-0 ${
                              isSaved
                                ? 'text-google-red'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            <span
                              className={`material-symbols-outlined text-[18px] ${
                                isSaved ? 'material-symbols-filled' : ''
                              }`}
                            >
                              favorite
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

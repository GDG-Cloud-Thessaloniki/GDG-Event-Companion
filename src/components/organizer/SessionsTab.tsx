import {
  EventData,
  getSessionTypes,
  Session,
  SessionType,
  Speaker,
} from '../../types/event';

const ALL_SESSION_TYPES: { id: SessionType; label: string }[] = [
  { id: 'talk', label: 'Talk' },
  { id: 'workshop', label: 'Workshop' },
  { id: 'keynote', label: 'Keynote' },
  { id: 'break', label: 'Break' },
  { id: 'raffle', label: 'Raffle' },
];

interface SessionsTabProps {
  draft: EventData;
  selectedSessionId: string;
  onSelectSessionId: (id: string) => void;
  applyDraft: (updater: (prev: EventData) => EventData) => void;
}

export function SessionsTab({
  draft,
  selectedSessionId,
  onSelectSessionId,
  applyDraft,
}: SessionsTabProps) {
  const handleAddSession = () => {
    const newId = `s-${Date.now().toString().slice(-5)}`;
    const newSession: Session = {
      id: newId,
      roomId: draft.rooms[0]?.id ?? 'main',
      startTime: '15:00',
      endTime: '15:45',
      durationMinutes: 45,
      title: 'New Session Title',
      types: ['talk'],
      speakers: [
        {
          name: 'Speaker Name',
          role: 'Software Engineer',
          company: draft.chapterName,
          avatarUrl: '',
          bio: 'Speaker biography.',
          socials: {},
        },
      ],
      abstract: 'Session description and key takeaways.',
      tags: ['GDG'],
    };
    applyDraft((d) => ({ ...d, sessions: [...d.sessions, newSession] }));
    onSelectSessionId(newId);
  };

  const handleMoveSession = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.sessions.length) return;
    applyDraft((d) => {
      const copy = [...d.sessions];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...d, sessions: copy };
    });
  };

  const handleDeleteSession = (sessionId: string) => {
    applyDraft((d) => {
      const next = d.sessions.filter((s) => s.id !== sessionId);
      if (selectedSessionId === sessionId) {
        onSelectSessionId(next[0]?.id ?? '');
      }
      return { ...d, sessions: next };
    });
  };

  const activeSession = draft.sessions.find((s) => s.id === selectedSessionId);
  const activeSessionIndex = draft.sessions.findIndex((s) => s.id === selectedSessionId);

  return (
    <section className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-gutter-lg items-start no-print">
      {/* Session List + Reorder */}
      <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-xs">
          <h2 className="font-title text-title-md">Sessions</h2>
          <button
            type="button"
            onClick={handleAddSession}
            className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop font-label text-label-sm"
          >
            + Add
          </button>
        </div>

        <div className="flex flex-col gap-gutter-xs max-h-[520px] overflow-y-auto pr-1">
          {draft.sessions.map((s, idx) => (
            <div
              key={s.id}
              className={`p-gutter-sm rounded-lg border-[1.5px] flex items-center justify-between gap-gutter-xs cursor-pointer ${
                s.id === selectedSessionId
                  ? 'border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main'
                  : 'border-light-outline-subtle dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container'
              }`}
              onClick={() => onSelectSessionId(s.id)}
            >
              <div className="min-w-0">
                <div className="font-mono text-mono-sm tabular-nums">{s.startTime}</div>
                <div className="font-label text-label-sm truncate">{s.title}</div>
              </div>
              <div className="flex flex-col gap-0.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMoveSession(idx, -1);
                  }}
                  aria-label="Move session up"
                  className="text-[12px] px-1 rounded border border-light-outline-subtle disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={idx === draft.sessions.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMoveSession(idx, 1);
                  }}
                  aria-label="Move session down"
                  className="text-[12px] px-1 rounded border border-light-outline-subtle disabled:opacity-30"
                >
                  ↓
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Session Editor */}
      {activeSession ? (
        <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Editing Session #{activeSessionIndex + 1} ({activeSession.id})
            </span>
            <button
              type="button"
              onClick={() => handleDeleteSession(activeSession.id)}
              className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle font-label text-label-sm"
            >
              Delete Session
            </button>
          </div>

          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>Title</span>
            <input
              type="text"
              value={activeSession.title}
              onChange={(e) =>
                applyDraft((d) => ({
                  ...d,
                  sessions: d.sessions.map((s) =>
                    s.id === activeSession.id ? { ...s, title: e.target.value } : s
                  ),
                }))
              }
              className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Room</span>
              <select
                value={activeSession.roomId}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    sessions: d.sessions.map((s) =>
                      s.id === activeSession.id ? { ...s, roomId: e.target.value } : s
                    ),
                  }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-mono-sm"
              >
                {draft.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Start Time</span>
              <input
                type="text"
                value={activeSession.startTime}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    sessions: d.sessions.map((s) =>
                      s.id === activeSession.id ? { ...s, startTime: e.target.value } : s
                    ),
                  }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-mono-sm"
              />
            </label>

            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>End Time</span>
              <input
                type="text"
                value={activeSession.endTime}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    sessions: d.sessions.map((s) =>
                      s.id === activeSession.id ? { ...s, endTime: e.target.value } : s
                    ),
                  }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-sm py-gutter-xs font-mono text-mono-sm"
              />
            </label>
          </div>

          {/* Multi-Select Session Types */}
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm">
              Session Types (multi-select or None)
            </span>
            <div className="flex items-center gap-gutter-xs flex-wrap">
              {(() => {
                const currentTypes = getSessionTypes(activeSession);
                return (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        applyDraft((d) => ({
                          ...d,
                          sessions: d.sessions.map((s) =>
                            s.id === activeSession.id
                              ? { ...s, types: [], type: undefined }
                              : s
                          ),
                        }))
                      }
                      aria-pressed={currentTypes.length === 0}
                      className={`px-gutter-md py-1 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-sm transition-colors ${
                        currentTypes.length === 0
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container dark:bg-dark-surface-container'
                      }`}
                    >
                      None (Clear)
                    </button>
                    {ALL_SESSION_TYPES.map((opt) => {
                      const active = currentTypes.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            const nextTypes = active
                              ? currentTypes.filter((t) => t !== opt.id)
                              : [...currentTypes, opt.id];
                            applyDraft((d) => ({
                              ...d,
                              sessions: d.sessions.map((s) =>
                                s.id === activeSession.id
                                  ? { ...s, types: nextTypes, type: undefined }
                                  : s
                              ),
                            }));
                          }}
                          className={`px-gutter-md py-1 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-sm transition-colors ${
                            active
                              ? 'bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main'
                              : 'bg-light-surface-container dark:bg-dark-surface-container'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </>
                );
              })()}
            </div>
          </div>

          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>Abstract / Description</span>
            <textarea
              rows={4}
              value={activeSession.abstract}
              onChange={(e) =>
                applyDraft((d) => ({
                  ...d,
                  sessions: d.sessions.map((s) =>
                    s.id === activeSession.id ? { ...s, abstract: e.target.value } : s
                  ),
                }))
              }
              className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container p-gutter-sm font-body text-body-sm"
            />
          </label>

          {/* Speakers */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-subtle dark:border-dark-outline-subtle">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg">Speakers</span>
              <button
                type="button"
                onClick={() => {
                  const newSpeaker: Speaker = {
                    name: 'New Speaker',
                    role: 'Engineer',
                    company: '',
                    avatarUrl: '',
                    bio: '',
                    socials: {},
                  };
                  applyDraft((d) => ({
                    ...d,
                    sessions: d.sessions.map((s) =>
                      s.id === activeSession.id
                        ? { ...s, speakers: [...s.speakers, newSpeaker] }
                        : s
                    ),
                  }));
                }}
                className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm"
              >
                + Add Speaker
              </button>
            </div>

            {activeSession.speakers.map((sp, spIdx) => (
              <div
                key={spIdx}
                className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm">Speaker #{spIdx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id
                            ? {
                                ...s,
                                speakers: s.speakers.filter((_, i) => i !== spIdx),
                              }
                            : s
                        ),
                      }))
                    }
                    className="font-mono text-mono-sm text-google-red"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={sp.name}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id
                            ? {
                                ...s,
                                speakers: s.speakers.map((item, i) =>
                                  i === spIdx ? { ...item, name: e.target.value } : item
                                ),
                              }
                            : s
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                  />
                  <input
                    type="text"
                    placeholder="Role / Title"
                    value={sp.role}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id
                            ? {
                                ...s,
                                speakers: s.speakers.map((item, i) =>
                                  i === spIdx ? { ...item, role: e.target.value } : item
                                ),
                              }
                            : s
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                  />
                  <input
                    type="text"
                    placeholder="Company"
                    value={sp.company}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id
                            ? {
                                ...s,
                                speakers: s.speakers.map((item, i) =>
                                  i === spIdx ? { ...item, company: e.target.value } : item
                                ),
                              }
                            : s
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                  />
                  <input
                    type="text"
                    placeholder="Photo URL (avatarUrl)"
                    value={sp.avatarUrl ?? ''}
                    onChange={(e) =>
                      applyDraft((d) => ({
                        ...d,
                        sessions: d.sessions.map((s) =>
                          s.id === activeSession.id
                            ? {
                                ...s,
                                speakers: s.speakers.map((item, i) =>
                                  i === spIdx
                                    ? { ...item, avatarUrl: e.target.value }
                                    : item
                                ),
                              }
                            : s
                        ),
                      }))
                    }
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-gutter-xs flex-wrap">
                    <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Recommended path: ./assets/speakers/{draft.eventId}/speaker-name.jpg
                    </span>
                    <label className="cursor-pointer px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main font-label text-label-sm">
                      Preview Local Photo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              const dataUrl = reader.result;
                              applyDraft((d) => ({
                                ...d,
                                sessions: d.sessions.map((s) =>
                                  s.id === activeSession.id
                                    ? {
                                        ...s,
                                        speakers: s.speakers.map((item, i) =>
                                          i === spIdx
                                            ? { ...item, avatarUrl: dataUrl }
                                            : item
                                        ),
                                      }
                                    : s
                                ),
                              }));
                            }
                          };
                          reader.readAsDataURL(file);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {sp.avatarUrl && (
                    <div className="flex items-center gap-gutter-sm pt-1">
                      <img
                        src={sp.avatarUrl}
                        alt={sp.name}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-10 h-10 rounded-full object-cover border-[1.5px] border-light-outline dark:border-dark-outline"
                      />
                      <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {sp.avatarUrl.startsWith('data:')
                          ? 'Local preview embedded (replace with ./assets/speakers/... before committing)'
                          : sp.avatarUrl}
                      </span>
                    </div>
                  )}
                </div>
                <textarea
                  rows={2}
                  placeholder="Speaker Bio"
                  value={sp.bio ?? ''}
                  onChange={(e) =>
                    applyDraft((d) => ({
                      ...d,
                      sessions: d.sessions.map((s) =>
                        s.id === activeSession.id
                          ? {
                              ...s,
                              speakers: s.speakers.map((item, i) =>
                                i === spIdx ? { ...item, bio: e.target.value } : item
                              ),
                            }
                          : s
                      ),
                    }))
                  }
                  className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xs font-body text-body-sm"
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xl text-center">
          Select or add a session to edit.
        </div>
      )}
    </section>
  );
}

import { ChangeEvent } from 'react';
import { EventData, Organizer, ThemePreset } from '../../types/event';

interface BrandingTabProps {
  draft: EventData;
  faviconPreview: string;
  applyDraft: (updater: (prev: EventData) => EventData) => void;
  onLogoUpload: (e: ChangeEvent<HTMLInputElement>) => void;
}

export function BrandingTab({
  draft,
  faviconPreview,
  applyDraft,
  onLogoUpload,
}: BrandingTabProps) {
  return (
    <section className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-lg no-print">
      <h2 className="font-headline text-title-md">Event Metadata &amp; Branding</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Event ID (localStorage namespace)</span>
          <input
            type="text"
            value={draft.eventId}
            onChange={(e) => applyDraft((d) => ({ ...d, eventId: e.target.value }))}
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
          />
        </label>
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Chapter Name</span>
          <input
            type="text"
            value={draft.chapterName}
            onChange={(e) => applyDraft((d) => ({ ...d, chapterName: e.target.value }))}
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
          />
        </label>
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Event Name</span>
          <input
            type="text"
            value={draft.eventName}
            onChange={(e) => applyDraft((d) => ({ ...d, eventName: e.target.value }))}
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
          />
        </label>
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Event Year</span>
          <input
            type="text"
            value={draft.eventYear}
            onChange={(e) => applyDraft((d) => ({ ...d, eventYear: e.target.value }))}
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
          />
        </label>
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Location (Venue Name)</span>
          <input
            type="text"
            value={draft.location}
            onChange={(e) => applyDraft((d) => ({ ...d, location: e.target.value }))}
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
          />
        </label>
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Venue Address</span>
          <input
            type="text"
            value={draft.venueAddress ?? draft.info.venueAddress ?? ''}
            onChange={(e) =>
              applyDraft((d) => ({
                ...d,
                venueAddress: e.target.value,
                info: { ...d.info, venueAddress: e.target.value },
              }))
            }
            placeholder="Komotinis 2, Thessaloniki 546 55"
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
          />
        </label>
        <label className="flex flex-col gap-1 font-label text-label-sm sm:col-span-2">
          <span>Google Maps URL</span>
          <input
            type="url"
            value={draft.googleMapsUrl ?? draft.info.mapsUrl ?? ''}
            onChange={(e) =>
              applyDraft((d) => ({
                ...d,
                googleMapsUrl: e.target.value,
                info: { ...d.info, mapsUrl: e.target.value },
              }))
            }
            placeholder="https://maps.google.com/?q=..."
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
          />
        </label>
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Date (YYYY-MM-DD)</span>
          <input
            type="date"
            value={draft.date}
            onChange={(e) => applyDraft((d) => ({ ...d, date: e.target.value }))}
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
          />
        </label>
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Timezone (IANA)</span>
          <input
            type="text"
            value={draft.timezone ?? 'Europe/Athens'}
            onChange={(e) => applyDraft((d) => ({ ...d, timezone: e.target.value }))}
            placeholder="Europe/Athens"
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
          />
        </label>
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Theme Preset</span>
          <select
            value={draft.themePreset}
            onChange={(e) =>
              applyDraft((d) => ({ ...d, themePreset: e.target.value as ThemePreset }))
            }
            className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-mono text-mono-sm"
          >
            <option value="devfest">devfest</option>
            <option value="build-with-ai">build-with-ai</option>
            <option value="default">default</option>
          </select>
        </label>
      </div>

      {/* Host Chapter Profile Editor */}
      <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-gutter-sm">
        <h3 className="font-label text-label-lg">Host Chapter Profile (Info Screen)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>Chapter Display Name</span>
            <input
              type="text"
              value={draft.chapter?.name ?? draft.chapterName}
              onChange={(e) =>
                applyDraft((d) => ({
                  ...d,
                  chapter: {
                    name: e.target.value,
                    logoUrl: d.chapter?.logoUrl ?? d.logoUrl,
                    description: d.chapter?.description ?? '',
                    socials: d.chapter?.socials ?? {},
                  },
                }))
              }
              className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>Chapter Logo URL</span>
            <input
              type="text"
              value={draft.chapter?.logoUrl ?? ''}
              onChange={(e) =>
                applyDraft((d) => ({
                  ...d,
                  chapter: {
                    name: d.chapter?.name ?? d.chapterName,
                    logoUrl: e.target.value,
                    description: d.chapter?.description ?? '',
                    socials: d.chapter?.socials ?? {},
                  },
                }))
              }
              placeholder="./assets/gdg-cloud-thessaloniki-logo.png"
              className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1 font-label text-label-sm">
          <span>Chapter Description</span>
          <textarea
            rows={2}
            value={draft.chapter?.description ?? ''}
            onChange={(e) =>
              applyDraft((d) => ({
                ...d,
                chapter: {
                  name: d.chapter?.name ?? d.chapterName,
                  logoUrl: d.chapter?.logoUrl ?? d.logoUrl,
                  description: e.target.value,
                  socials: d.chapter?.socials ?? {},
                },
              }))
            }
            className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-sm font-body text-body-sm"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
          {(
            [
              { key: 'website', label: 'Website URL' },
              { key: 'linkedin', label: 'LinkedIn URL' },
              { key: 'instagram', label: 'Instagram URL' },
              { key: 'github', label: 'GitHub URL' },
            ] as const
          ).map((field) => (
            <label key={field.key} className="flex flex-col gap-1 font-label text-label-sm">
              <span>{field.label}</span>
              <input
                type="url"
                value={draft.chapter?.socials?.[field.key] ?? ''}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    chapter: {
                      name: d.chapter?.name ?? d.chapterName,
                      logoUrl: d.chapter?.logoUrl ?? d.logoUrl,
                      description: d.chapter?.description ?? '',
                      socials: {
                        ...(d.chapter?.socials ?? {}),
                        [field.key]: e.target.value,
                      },
                    },
                  }))
                }
                placeholder="https://..."
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Event Logo & Favicon Tester */}
      <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
          <span className="font-label text-label-lg">
            Event Logo &amp; Automatic 64×64 Favicon Preview
          </span>
          <label className="cursor-pointer px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main font-label text-label-sm">
            Upload Local Image
            <input
              type="file"
              accept="image/png,image/jpeg,image/svg+xml,image/webp"
              onChange={onLogoUpload}
              className="hidden"
            />
          </label>
        </div>
        <input
          type="text"
          value={draft.logoUrl ?? ''}
          onChange={(e) => applyDraft((d) => ({ ...d, logoUrl: e.target.value }))}
          placeholder="./assets/logo.png or https://..."
          className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-mono text-mono-sm"
        />
        <div className="flex items-center gap-gutter-xl pt-gutter-xs flex-wrap">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Header (max 44px):
            </span>
            {draft.logoUrl ? (
              <img
                src={draft.logoUrl}
                alt="Header logo preview"
                className="max-h-[44px] w-auto object-contain rounded-sm border border-light-outline-subtle bg-white p-1"
              />
            ) : (
              <span className="font-mono text-mono-sm">None</span>
            )}
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              64×64 Favicon:
            </span>
            {faviconPreview ? (
              <img src={faviconPreview} alt="Favicon preview" className="w-8 h-8" />
            ) : (
              <span className="font-mono text-mono-sm">N/A</span>
            )}
          </div>
        </div>
      </div>

      {/* Organizers Editor */}
      <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h3 className="font-label text-label-lg">Organizers (Info Screen)</h3>
          <button
            type="button"
            onClick={() => {
              const newOrg: Organizer = {
                name: 'New Organizer',
                role: 'Organizer',
                avatarUrl: './assets/organizers/organizer.jpg',
                linkedinUrl: '',
              };
              applyDraft((d) => ({
                ...d,
                info: { ...d.info, organizers: [...d.info.organizers, newOrg] },
              }));
            }}
            className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop font-label text-label-sm"
          >
            + Add Organizer
          </button>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          {draft.info.organizers.map((org, idx) => (
            <div
              key={idx}
              className="p-gutter-sm rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs"
            >
              <input
                type="text"
                aria-label="Organizer name"
                placeholder="Full Name"
                value={org.name}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    info: {
                      ...d.info,
                      organizers: d.info.organizers.map((item, i) =>
                        i === idx ? { ...item, name: e.target.value } : item
                      ),
                    },
                  }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-1 font-body text-body-sm"
              />
              <input
                type="text"
                aria-label="Organizer role"
                placeholder="Role (e.g. Lead Organizer)"
                value={org.role}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    info: {
                      ...d.info,
                      organizers: d.info.organizers.map((item, i) =>
                        i === idx ? { ...item, role: e.target.value } : item
                      ),
                    },
                  }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-1 font-body text-body-sm"
              />
              <input
                type="text"
                aria-label="Organizer avatarUrl"
                placeholder="./assets/organizers/name.jpg"
                value={org.avatarUrl ?? ''}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    info: {
                      ...d.info,
                      organizers: d.info.organizers.map((item, i) =>
                        i === idx ? { ...item, avatarUrl: e.target.value } : item
                      ),
                    },
                  }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-1 font-mono text-mono-sm"
              />
              <div className="flex items-center gap-gutter-xs">
                <input
                  type="url"
                  aria-label="Organizer LinkedIn URL"
                  placeholder="https://www.linkedin.com/in/..."
                  value={org.linkedinUrl ?? ''}
                  onChange={(e) =>
                    applyDraft((d) => ({
                      ...d,
                      info: {
                        ...d.info,
                        organizers: d.info.organizers.map((item, i) =>
                          i === idx ? { ...item, linkedinUrl: e.target.value } : item
                        ),
                      },
                    }))
                  }
                  className="flex-1 min-w-0 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-1 font-mono text-mono-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    applyDraft((d) => ({
                      ...d,
                      info: {
                        ...d.info,
                        organizers: d.info.organizers.filter((_, i) => i !== idx),
                      },
                    }))
                  }
                  className="font-mono text-mono-sm text-google-red px-2"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

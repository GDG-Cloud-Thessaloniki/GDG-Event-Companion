import { useState } from 'react';
import { DemoTimeConfig, EventData } from '../types/event';

interface InfoViewProps {
  event: EventData;
  demoTime: DemoTimeConfig;
  onChangeDemoTime: (config: DemoTimeConfig) => void;
}

export function InfoView({ event, demoTime, onChangeDemoTime }: InfoViewProps) {
  const [copiedWifi, setCopiedWifi] = useState(false);

  const handleCopyWifi = async () => {
    if (!event.info.wifi) return;
    try {
      await navigator.clipboard.writeText(event.info.wifi.password);
      setCopiedWifi(true);
      setTimeout(() => setCopiedWifi(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-gutter-xl">
      {/* Event Overview */}
      <section className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none">
        <div>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            // EVENT GUIDE
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg mt-gutter-xs">
            {event.chapterName} — {event.eventName} {event.eventYear}
          </h1>
        </div>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {event.info.description}
        </p>

        {/* Venue & Wi-Fi */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              VENUE
            </span>
            <span className="font-title text-title-md">{event.info.venueName}</span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {event.info.venueAddress}
            </span>
            {event.info.mapsUrl && (
              <a
                href={event.info.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-gutter-xs inline-flex items-center gap-1 font-label text-label-sm text-google-blue hover:underline"
              >
                <span className="material-symbols-outlined text-[16px]">location_on</span>
                Open in Google Maps
              </a>
            )}
          </div>

          {event.info.wifi && (
            <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                EVENT WI-FI
              </span>
              <span className="font-title text-title-md font-mono">{event.info.wifi.ssid}</span>
              <div className="flex items-center justify-between gap-gutter-sm mt-gutter-xs">
                <code className="font-mono text-mono-sm px-2 py-1 rounded border border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface">
                  {event.info.wifi.password}
                </code>
                <button
                  type="button"
                  onClick={handleCopyWifi}
                  className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
                >
                  {copiedWifi ? 'Copied!' : 'Copy Pass'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Demo Live Time Simulator */}
      <section className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md flex-wrap">
          <div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              // TESTING &amp; PREVIEW
            </span>
            <h2 className="font-title text-title-md mt-0.5">Demo Live Time</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Simulate event day ({event.date}) to preview LIVE NOW badges before the conference starts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeDemoTime({ ...demoTime, enabled: !demoTime.enabled })}
            aria-pressed={demoTime.enabled}
            className={`px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-sm transition-colors duration-state-change ${
              demoTime.enabled
                ? 'bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle'
                : 'bg-light-surface-container dark:bg-dark-surface-container'
            }`}
          >
            {demoTime.enabled ? 'Demo Mode: ON' : 'Demo Mode: OFF'}
          </button>
        </div>

        {demoTime.enabled && (
          <div className="flex items-center gap-gutter-sm flex-wrap pt-gutter-sm border-t border-light-outline-subtle dark:border-dark-outline-subtle">
            <label htmlFor="demo-time-input" className="font-label text-label-sm">
              Simulated Time:
            </label>
            <input
              id="demo-time-input"
              type="time"
              value={demoTime.time}
              onChange={(e) => onChangeDemoTime({ ...demoTime, time: e.target.value })}
              className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-xs font-mono text-mono-sm"
            />
            {['10:45', '11:30', '14:20', '18:10'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeDemoTime({ enabled: true, time: preset })}
                className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container font-mono text-mono-sm hover:bg-light-track-main dark:hover:bg-dark-track-main"
              >
                {preset}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Organizers & Code of Conduct */}
      <section className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md">Organizers ({event.chapterName})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          {event.info.organizers.map((org) => (
            <div
              key={org.name}
              className="p-gutter-md rounded-md border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-between gap-gutter-sm"
            >
              <div>
                <div className="font-label text-label-lg">{org.name}</div>
                <div className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {org.role}
                </div>
              </div>
              {org.handle && (
                <span className="font-mono text-mono-sm text-google-blue">{org.handle}</span>
              )}
            </div>
          ))}
        </div>

        <div className="pt-gutter-md border-t border-light-outline-subtle dark:border-dark-outline-subtle">
          <h3 className="font-label text-label-lg mb-gutter-xs">Code of Conduct</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {event.info.codeOfConduct}
          </p>
        </div>
      </section>
    </div>
  );
}

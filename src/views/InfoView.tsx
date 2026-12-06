import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { DemoTimeConfig, EventData } from '../types/event';

interface InfoViewProps {
  event: EventData;
  demoTime: DemoTimeConfig;
  onChangeDemoTime: (config: DemoTimeConfig) => void;
}

interface ValidationResult {
  valid: boolean;
  errors: string[];
  summary: string;
}

function validateEventJson(raw: string): ValidationResult {
  try {
    const parsed = JSON.parse(raw) as Partial<EventData>;
    const errors: string[] = [];

    if (!parsed.eventId) errors.push('Missing "eventId" string.');
    if (!parsed.eventName) errors.push('Missing "eventName" string.');
    if (!parsed.date || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.date)) {
      errors.push('"date" must be YYYY-MM-DD.');
    }
    if (!Array.isArray(parsed.rooms) || parsed.rooms.length < 1 || parsed.rooms.length > 3) {
      errors.push('"rooms" must be an array of 1 to 3 rooms.');
    }
    if (!Array.isArray(parsed.sessions)) {
      errors.push('"sessions" must be an array.');
    } else if (Array.isArray(parsed.rooms)) {
      const roomIds = new Set(parsed.rooms.map((r) => r.id));
      parsed.sessions.forEach((s, idx) => {
        if (!s.id || !s.title) errors.push(`Session #${idx + 1} missing id or title.`);
        if (!roomIds.has(s.roomId)) {
          errors.push(`Session "${s.title || idx}" references unknown roomId "${s.roomId}".`);
        }
      });
    }
    if (!Array.isArray(parsed.raffles)) {
      errors.push('"raffles" must be an array.');
    }

    return {
      valid: errors.length === 0,
      errors,
      summary: `${parsed.rooms?.length ?? 0} rooms • ${parsed.sessions?.length ?? 0} sessions • ${
        parsed.raffles?.length ?? 0
      } raffles`,
    };
  } catch (err) {
    return {
      valid: false,
      errors: [err instanceof Error ? err.message : 'Invalid JSON syntax'],
      summary: 'Syntax error',
    };
  }
}

export function InfoView({ event, demoTime, onChangeDemoTime }: InfoViewProps) {
  const [copiedWifi, setCopiedWifi] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  // QR Generator state
  const [selectedRaffleCode, setSelectedRaffleCode] = useState<string>(
    event.raffles[0]?.code ?? 'GDG-RAFFLE-CLOUD26'
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // JSON Editor state
  const [jsonDraft, setJsonDraft] = useState<string>(() => JSON.stringify(event, null, 2));

  useEffect(() => {
    setJsonDraft(JSON.stringify(event, null, 2));
  }, [event]);

  useEffect(() => {
    if (!adminOpen || !selectedRaffleCode.trim()) return;
    QRCode.toDataURL(selectedRaffleCode.trim(), {
      width: 320,
      margin: 2,
      color: { dark: '#1E1E1E', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [adminOpen, selectedRaffleCode]);

  const validation = useMemo(() => validateEventJson(jsonDraft), [jsonDraft]);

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

  const handleDownloadJson = () => {
    const blob = new Blob([jsonDraft], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'event.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
        <h2 className="font-title text-title-md">Organizers</h2>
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

      {/* Organizer / Admin Helper Mode */}
      <section className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md">
          <div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              // ORGANIZER TOOLS
            </span>
            <h2 className="font-title text-title-md mt-0.5">Admin Helper Mode</h2>
          </div>
          <button
            type="button"
            onClick={() => setAdminOpen((v) => !v)}
            aria-expanded={adminOpen}
            className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break font-label text-label-sm"
          >
            {adminOpen ? 'Hide Tools' : 'Open Tools'}
          </button>
        </div>

        {adminOpen && (
          <div className="flex flex-col gap-gutter-xl pt-gutter-md border-t border-light-outline-subtle dark:border-dark-outline-subtle">
            {/* QR Code Generator */}
            <div className="flex flex-col gap-gutter-md">
              <h3 className="font-headline text-title-md">1. Raffle QR Code Generator</h3>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-gutter-lg items-center">
                <div className="flex flex-col gap-gutter-sm">
                  <label htmlFor="raffle-select" className="font-label text-label-sm">
                    Select Raffle from event.json
                  </label>
                  <select
                    id="raffle-select"
                    value={selectedRaffleCode}
                    onChange={(e) => setSelectedRaffleCode(e.target.value)}
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-lg py-gutter-sm font-mono text-mono-sm"
                  >
                    {event.raffles.map((r) => (
                      <option key={r.id} value={r.code}>
                        {r.title} ({r.code})
                      </option>
                    ))}
                  </select>

                  <label htmlFor="custom-qr-input" className="font-label text-label-sm mt-gutter-xs">
                    Or enter custom code
                  </label>
                  <input
                    id="custom-qr-input"
                    type="text"
                    value={selectedRaffleCode}
                    onChange={(e) => setSelectedRaffleCode(e.target.value)}
                    className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-lg py-gutter-sm font-mono text-mono-sm"
                  />

                  <div className="flex items-center gap-gutter-sm mt-gutter-xs no-print">
                    {qrDataUrl && (
                      <a
                        href={qrDataUrl}
                        download={`${selectedRaffleCode || 'raffle'}.png`}
                        className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
                      >
                        Download PNG
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm"
                    >
                      Print QR Poster
                    </button>
                  </div>
                </div>

                <div className="p-gutter-md rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-white flex flex-col items-center gap-gutter-xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR code for ${selectedRaffleCode}`}
                      className="w-44 h-44"
                    />
                  ) : (
                    <div className="w-44 h-44 flex items-center justify-center font-mono text-mono-sm text-light-on-surface-variant">
                      Enter code
                    </div>
                  )}
                  <span className="font-mono text-mono-sm text-[#1E1E1E]">
                    {selectedRaffleCode}
                  </span>
                </div>
              </div>
            </div>

            {/* JSON Schedule Editor & Validator */}
            <div className="flex flex-col gap-gutter-sm no-print">
              <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                <h3 className="font-headline text-title-md">2. event.json Editor &amp; Validator</h3>
                <span
                  className={`font-mono text-mono-sm px-gutter-md py-0.5 rounded-full border-[1.5px] ${
                    validation.valid
                      ? 'border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop'
                      : 'border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle'
                  }`}
                >
                  {validation.valid ? `VALID • ${validation.summary}` : 'INVALID JSON'}
                </span>
              </div>

              {!validation.valid && (
                <ul className="rounded-lg border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle p-gutter-md font-mono text-mono-sm list-disc pl-6">
                  {validation.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}

              <textarea
                aria-label="event.json editor"
                value={jsonDraft}
                onChange={(e) => setJsonDraft(e.target.value)}
                rows={12}
                spellCheck={false}
                className="w-full rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container p-gutter-md font-mono text-mono-sm focus:outline-none focus:ring-2 focus:ring-google-blue"
              />

              <div className="flex items-center gap-gutter-sm flex-wrap">
                <button
                  type="button"
                  disabled={!validation.valid}
                  onClick={handleDownloadJson}
                  className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary disabled:opacity-40 font-label text-label-sm"
                >
                  Download event.json
                </button>
                <button
                  type="button"
                  onClick={() => setJsonDraft(JSON.stringify(event, null, 2))}
                  className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm"
                >
                  Reset to Loaded Event
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { EventData } from '../types/event';
import { SpeakerAvatar } from '../components/SpeakerAvatar';
import { buildWifiQrPayload } from '../utils/wifi';

interface InfoViewProps {
  event: EventData;
}

export function InfoView({ event }: InfoViewProps) {
  const [copiedWifi, setCopiedWifi] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showWifiQr, setShowWifiQr] = useState(false);
  const [wifiQrUrl, setWifiQrUrl] = useState('');
  const [chapterLogoError, setChapterLogoError] = useState(false);

  const venueName = event.info.venueName || event.location;
  const venueAddress = event.venueAddress || event.info.venueAddress;
  const mapsUrl = event.googleMapsUrl || event.info.mapsUrl;

  const chapterName = event.chapter?.name || event.chapterName;
  const chapterLogo = event.chapter?.logoUrl || event.logoUrl;
  const chapterDesc = event.chapter?.description;
  const chapterSocials = [
    { key: 'website', label: 'Website', icon: 'language', url: event.chapter?.socials?.website },
    { key: 'linkedin', label: 'LinkedIn', icon: 'work', url: event.chapter?.socials?.linkedin },
    { key: 'instagram', label: 'Instagram', icon: 'photo_camera', url: event.chapter?.socials?.instagram },
    { key: 'github', label: 'GitHub', icon: 'code', url: event.chapter?.socials?.github },
  ].filter((item) => Boolean(item.url && item.url.trim()));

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

  useEffect(() => {
    if (!showWifiQr || !event.info.wifi) return;
    let cancelled = false;
    const payload = buildWifiQrPayload({
      ssid: event.info.wifi.ssid,
      password: event.info.wifi.password,
      security: event.info.wifi.security ?? 'WPA',
    });

    import('qrcode')
      .then((QRCode) =>
        QRCode.toDataURL(payload, {
          width: 220,
          margin: 2,
          color: { dark: '#1E1E1E', light: '#FFFFFF' },
        })
      )
      .then((url) => {
        if (!cancelled) setWifiQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setWifiQrUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [showWifiQr, event.info.wifi]);

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-gutter-xl">
      {/* Event Overview & Venue */}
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
          <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                VENUE
              </span>
              <span className="font-title text-title-md">{venueName}</span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {venueAddress}
              </span>
            </div>
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-opacity"
              >
                <span className="material-symbols-outlined text-[16px]">location_on</span>
                <span>Open in Google Maps</span>
              </a>
            )}
          </div>

          {event.info.wifi && (
            <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex flex-col justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    EVENT WI-FI
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded-full border border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface">
                    {event.info.wifi.security ?? 'WPA'}
                  </span>
                </div>
                <span className="font-title text-title-md font-mono">{event.info.wifi.ssid}</span>
              </div>

              <div className="flex items-center gap-gutter-xs">
                <code className="flex-1 min-w-0 font-mono text-mono-sm px-2.5 py-1.5 rounded border border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface truncate">
                  {showPassword ? event.info.wifi.password : '••••••••••••'}
                </code>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide Password' : 'Show Password'}
                  title={showPassword ? 'Hide Password' : 'Show Password'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-track-main dark:hover:bg-dark-track-main shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyWifi}
                  className="px-gutter-md py-1 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shrink-0"
                >
                  {copiedWifi ? 'Copied!' : 'Copy'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowWifiQr((v) => !v)}
                aria-expanded={showWifiQr}
                className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-track-break dark:hover:bg-dark-track-break font-label text-label-sm transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
                <span>{showWifiQr ? 'Hide Wi-Fi QR' : 'Show Wi-Fi QR'}</span>
              </button>

              {showWifiQr && wifiQrUrl && (
                <div className="p-gutter-md rounded-lg border-[1.5px] border-[#1E1E1E] bg-white text-[#1E1E1E] flex flex-col items-center text-center gap-gutter-xs">
                  <img
                    src={wifiQrUrl}
                    alt={`Wi-Fi QR code for ${event.info.wifi.ssid}`}
                    className="w-40 h-40"
                  />
                  <span className="font-body text-body-sm text-[#5F6368]">
                    Scan with your phone camera to connect automatically
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Chapter Profile Card */}
      <section
        aria-label="Chapter profile"
        className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-center gap-gutter-md flex-wrap">
          {chapterLogo && !chapterLogoError && (
            <div className="h-12 px-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-white flex items-center justify-center shrink-0">
              <img
                src={chapterLogo}
                alt={`${chapterName} logo`}
                onError={() => setChapterLogoError(true)}
                className="max-h-9 w-auto object-contain"
              />
            </div>
          )}
          <div className="min-w-0">
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              // HOST CHAPTER
            </span>
            <h2 className="font-headline text-headline-lg-mobile mt-0.5">{chapterName}</h2>
          </div>
        </div>

        {chapterDesc && (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {chapterDesc}
          </p>
        )}

        {chapterSocials.length > 0 && (
          <div className="flex items-center gap-gutter-sm flex-wrap pt-gutter-xs">
            {chapterSocials.map((social) => (
              <a
                key={social.key}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-track-main dark:hover:bg-dark-track-main font-label text-label-sm transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[16px]">{social.icon}</span>
                <span>{social.label}</span>
              </a>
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
              <div className="flex items-center gap-gutter-sm min-w-0">
                <SpeakerAvatar
                  speaker={{
                    name: org.name,
                    role: org.role,
                    company: '',
                    avatarUrl: org.avatarUrl,
                  }}
                  sizeClass="w-11 h-11"
                />
                <div className="min-w-0">
                  <div className="font-label text-label-lg truncate">{org.name}</div>
                  <div className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {org.role}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-gutter-xs shrink-0">
                {org.linkedinUrl && org.linkedinUrl.trim() && (
                  <a
                    href={org.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${org.name} on LinkedIn`}
                    className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-track-main dark:hover:bg-dark-track-main font-mono text-mono-sm transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]">work</span>
                    <span>LinkedIn</span>
                  </a>
                )}
              </div>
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

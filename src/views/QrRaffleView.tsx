import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { EventData, RaffleEntry } from '../types/event';

interface QrRaffleViewProps {
  event: EventData;
  entries: RaffleEntry[];
  onRedeemCode: (rawCode: string) => { ok: boolean; message: string };
}

export function QrRaffleView({ event, entries, onRedeemCode }: QrRaffleViewProps) {
  const [manualCode, setManualCode] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    setFeedback(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is unavailable in this browser. Use the manual code input below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.play().catch(() => {});

        const scanFrame = () => {
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (!v || !canvas || !streamRef.current) return;

          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (decoded && decoded.data) {
                const res = onRedeemCode(decoded.data);
                setFeedback(res);
                if (res.ok) {
                  stopCamera();
                  return;
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };

        rafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch {
      setCameraError('Camera permission denied or no camera found. Use the manual code input below.');
      stopCamera();
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    const res = onRedeemCode(manualCode.trim());
    setFeedback(res);
    if (res.ok) {
      setManualCode('');
    }
  };

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-gutter-xl">
      {/* Top Section: QR Scanner */}
      <section
        aria-label="QR Scanner"
        className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col items-center gap-gutter-lg shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none"
      >
        <div className="w-full flex items-center justify-between gap-gutter-sm">
          <div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              // BOOTH CHECK-IN
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-gutter-xs">
              QR Raffle Scanner
            </h1>
          </div>
          <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop">
            {cameraActive ? '*SCANNING' : '*READY'}
          </span>
        </div>

        {/* Camera Viewfinder with Google 4-Color Corner Brackets */}
        <div className="relative w-60 h-60 rounded-xl bg-dark-canvas overflow-hidden flex flex-col items-center justify-center">
          {cameraActive && (
            <video
              ref={videoRef}
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <canvas ref={canvasRef} className="hidden" />

          {/* Top-Left Blue */}
          <span
            className="absolute top-3 left-3 w-8 h-8 border-t-4 border-l-4 border-google-blue rounded-tl-md z-10"
            aria-hidden="true"
          />
          {/* Top-Right Red */}
          <span
            className="absolute top-3 right-3 w-8 h-8 border-t-4 border-r-4 border-google-red rounded-tr-md z-10"
            aria-hidden="true"
          />
          {/* Bottom-Left Yellow */}
          <span
            className="absolute bottom-3 left-3 w-8 h-8 border-b-4 border-l-4 border-google-yellow rounded-bl-md z-10"
            aria-hidden="true"
          />
          {/* Bottom-Right Green */}
          <span
            className="absolute bottom-3 right-3 w-8 h-8 border-b-4 border-r-4 border-google-green rounded-br-md z-10"
            aria-hidden="true"
          />

          {!cameraActive && (
            <div className="flex flex-col items-center justify-center p-gutter-lg text-center z-10">
              <span className="material-symbols-outlined text-[48px] text-dark-on-surface opacity-85">
                qr_code_2
              </span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant mt-gutter-sm">
                ALIGN QR CODE
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          className={`inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-lg transition-colors duration-state-change ${
            cameraActive
              ? 'bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle'
              : 'bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">
            {cameraActive ? 'videocam_off' : 'photo_camera'}
          </span>
          <span>{cameraActive ? 'Stop Camera' : 'Start Camera Scanner'}</span>
        </button>

        {cameraError && (
          <p className="font-body text-body-sm text-google-red text-center">{cameraError}</p>
        )}

        <p className="font-body text-body-md text-center text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
          Scan a sponsor booth or session QR code to enter the raffle, or enter the code manually below.
        </p>

        {/* Fallback Manual Code Input */}
        <form onSubmit={handleManualSubmit} className="w-full flex items-center gap-gutter-sm">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            aria-label="Manual raffle code"
            placeholder={`Enter code (e.g. ${event.raffles[0]?.code ?? 'GDG-RAFFLE-CLOUD26'})`}
            className="flex-1 min-w-0 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface px-gutter-lg py-gutter-sm font-mono text-mono-sm focus:outline-none focus:ring-2 focus:ring-google-blue"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shrink-0"
          >
            Redeem
          </button>
        </form>

        {feedback && (
          <div
            role="status"
            className={`w-full rounded-lg border-[1.5px] px-gutter-md py-gutter-sm font-label text-label-sm flex items-center gap-gutter-sm ${
              feedback.ok
                ? 'border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop'
                : 'border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {feedback.ok ? 'check_circle' : 'error'}
            </span>
            <span>{feedback.message}</span>
          </div>
        )}
      </section>

      {/* Bottom Section: My Raffle Entries */}
      <section aria-label="My Raffle Entries" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-title-md">My Raffle Entries</h2>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {entries.length} {entries.length === 1 ? 'Entry' : 'Entries'}
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="font-display text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {'{ 0 }'}
            </span>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No raffle tickets collected yet. Visit sponsor booths or test with{' '}
              <code className="font-mono text-mono-sm px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container">
                {event.raffles[0]?.code ?? 'GDG-RAFFLE-CLOUD26'}
              </code>
              .
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {entries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex items-center justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {entry.ticketId} • {entry.sponsor}
                  </span>
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {entry.title}
                  </h3>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {entry.prize} • Scanned {entry.scannedAt}
                  </span>
                </div>

                <span
                  className={`font-label text-label-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline whitespace-nowrap shrink-0 ${
                    entry.status === 'active'
                      ? 'bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main'
                      : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {entry.status === 'active' ? 'Active Entry' : 'Completed'}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

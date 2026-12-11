import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { EventData, getEventActivities, ParticipationEntry } from '../types/event';

interface EngageViewProps {
  event: EventData;
  entries: ParticipationEntry[];
  initialCode?: string | null;
  onConsumeInitialCode?: () => void;
  onRedeemCode: (
    rawCode: string
  ) => { ok: boolean; message: string; entry?: ParticipationEntry };
}

const SCANNER_ELEMENT_ID = 'gdg-engage-qr-reader';

export function EngageView({
  event,
  entries,
  initialCode,
  onConsumeInitialCode,
  onRedeemCode,
}: EngageViewProps) {
  const [manualCode, setManualCode] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmedEntry, setConfirmedEntry] = useState<ParticipationEntry | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processedDeepLinkRef = useRef<string | null>(null);
  const activities = useMemo(() => getEventActivities(event), [event]);

  const stopCamera = useCallback(async () => {
    const scanner = scannerRef.current;
    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }
        scanner.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const openFormWithFallback = useCallback((entry: ParticipationEntry) => {
    setConfirmedEntry(entry);
    if (entry.formUrl) {
      window.open(entry.formUrl, '_blank', 'noopener,noreferrer');
    }
  }, []);

  // Auto-process deep-link #/engage?code=...
  useEffect(() => {
    if (!initialCode) return;
    if (processedDeepLinkRef.current === initialCode) return;
    processedDeepLinkRef.current = initialCode;

    const res = onRedeemCode(initialCode);
    setFeedback({ ok: res.ok, message: res.message });
    if (res.entry) {
      openFormWithFallback(res.entry);
    }
    onConsumeInitialCode?.();
  }, [initialCode, onConsumeInitialCode, onRedeemCode, openFormWithFallback]);

  const handleScanSuccess = (decodedText: string) => {
    const res = onRedeemCode(decodedText);
    setFeedback({ ok: res.ok, message: res.message });
    if (res.entry) {
      openFormWithFallback(res.entry);
      void stopCamera();
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    setFeedback(null);

    try {
      const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
      scannerRef.current = scanner;
      setCameraActive(true);

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 180, height: 180 } },
        (decodedText) => handleScanSuccess(decodedText),
        () => {
          // Ignore per-frame decode misses
        }
      );
    } catch {
      setCameraError(
        'Camera permission denied or no camera available. Use the manual code input below.'
      );
      await stopCamera();
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    const res = onRedeemCode(manualCode.trim());
    setFeedback({ ok: res.ok, message: res.message });
    if (res.ok) {
      setManualCode('');
    }
    if (res.entry) {
      openFormWithFallback(res.entry);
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
              // ENGAGE &amp; CHECK-IN
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-gutter-xs">
              Quizzes &amp; Raffles
            </h1>
          </div>
          <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop">
            {cameraActive ? '*SCANNING' : '*READY'}
          </span>
        </div>

        {/* Camera Viewfinder with Google 4-Color Corner Brackets */}
        <div className="relative w-60 h-60 rounded-xl bg-dark-canvas overflow-hidden flex flex-col items-center justify-center">
          <div
            id={SCANNER_ELEMENT_ID}
            className={`absolute inset-0 w-full h-full ${cameraActive ? 'block' : 'hidden'}`}
          />

          <span
            className="absolute top-3 left-3 w-8 h-8 border-t-4 border-l-4 border-google-blue rounded-tl-md z-10 pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute top-3 right-3 w-8 h-8 border-t-4 border-r-4 border-google-red rounded-tr-md z-10 pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute bottom-3 left-3 w-8 h-8 border-b-4 border-l-4 border-google-yellow rounded-bl-md z-10 pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute bottom-3 right-3 w-8 h-8 border-b-4 border-r-4 border-google-green rounded-br-md z-10 pointer-events-none"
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
          onClick={() => (cameraActive ? void stopCamera() : void startCamera())}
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
          Scan a quiz or sponsor raffle QR code, or enter the activity code manually below.
        </p>

        {/* Fallback Manual Code Input */}
        <form onSubmit={handleManualSubmit} className="w-full flex items-center gap-gutter-sm">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            aria-label="Manual activity code"
            placeholder={`Enter code (e.g. ${activities[0]?.code ?? 'DF26-QUIZ-01'})`}
            className="flex-1 min-w-0 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface px-gutter-lg py-gutter-sm font-mono text-mono-sm focus:outline-none focus:ring-2 focus:ring-google-blue"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shrink-0"
          >
            Redeem
          </button>
        </form>

        {feedback && !confirmedEntry && (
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

      {/* Prominent Confirmation Card with Google Form CTA */}
      {confirmedEntry && (
        <section
          role="dialog"
          aria-label="Complete your entry"
          className="rounded-xl border-[2.5px] border-google-blue bg-light-surface dark:bg-dark-surface p-gutter-lg shadow-[4px_4px_0px_#4285F4] dark:shadow-none flex flex-col gap-gutter-md"
        >
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[24px] text-google-green">
                check_circle
              </span>
              <div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {confirmedEntry.ticketId} • {confirmedEntry.type.toUpperCase()}
                </span>
                <h2 className="font-headline text-headline-lg-mobile">
                  {confirmedEntry.title}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmedEntry(null)}
              aria-label="Dismiss confirmation"
              className="w-8 h-8 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline flex items-center justify-center shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          <div className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break p-gutter-md flex items-start gap-gutter-sm">
            <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">
              info
            </span>
            <p className="font-body text-body-sm">
              <strong>Important:</strong> Your entry is recorded in the app, but you{' '}
              <strong>MUST</strong> fill in your Full Name, Email, and answer all questions
              in the Google Form to be eligible for the draw!
            </p>
          </div>

          {confirmedEntry.formUrl && (
            <a
              href={confirmedEntry.formUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-google-blue text-white font-label text-label-lg shadow-[2px_2px_0px_#1E1E1E] dark:shadow-none hover:opacity-95"
            >
              <span>Open Google Form</span>
              <span className="material-symbols-outlined text-[18px]">open_in_new</span>
            </a>
          )}
        </section>
      )}

      {/* Bottom Section: My Participations */}
      <section aria-label="My Participations" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-title-md">My Participations</h2>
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
              No participations recorded yet. Scan a booth QR code or test with{' '}
              <code className="font-mono text-mono-sm px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container">
                {activities[0]?.code ?? 'DF26-QUIZ-01'}
              </code>
              .
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {entries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-sm"
              >
                <div className="flex items-start justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <div className="flex items-center gap-gutter-xs flex-wrap">
                      <span
                        className={`font-mono text-[11px] px-gutter-sm py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline ${
                          entry.type === 'quiz'
                            ? 'bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main'
                            : 'bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle'
                        }`}
                      >
                        {entry.type.toUpperCase()}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {entry.ticketId} • {entry.sponsor}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {entry.title}
                    </h3>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {entry.prize} • {entry.scannedAt}
                    </span>
                  </div>

                  <span
                    className={`font-label text-label-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline whitespace-nowrap shrink-0 ${
                      entry.status === 'active'
                        ? 'bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop'
                        : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {entry.status === 'active' ? 'Recorded' : 'Completed'}
                  </span>
                </div>

                {entry.formUrl && (
                  <div className="pt-gutter-xs border-t border-light-outline-subtle dark:border-dark-outline-subtle flex justify-end">
                    <a
                      href={entry.formUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-track-main dark:hover:bg-dark-track-main font-label text-label-sm transition-colors"
                    >
                      <span>Re-open Form</span>
                      <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

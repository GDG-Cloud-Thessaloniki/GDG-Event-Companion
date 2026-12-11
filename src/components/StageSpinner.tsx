import { ChangeEvent, useEffect, useState } from 'react';
import { Activity } from '../types/event';
import { detectNameAndEmailColumns, maskEmail, parseCsv, ParsedCsv } from '../utils/csv';
import { buildPoolFromCsv, exportWinnersCsv } from '../utils/spinnerPool';
import { useStageSpinner } from '../hooks/useStageSpinner';

interface StageSpinnerProps {
  eventId: string;
  activities: Activity[];
}

export function StageSpinner({ eventId, activities }: StageSpinnerProps) {
  const [selectedActivityId, setSelectedActivityId] = useState<string>(
    activities[0]?.id ?? ''
  );
  const [maskEmails, setMaskEmails] = useState<boolean>(true);
  const [pendingCsv, setPendingCsv] = useState<ParsedCsv | null>(null);
  const [nameCol, setNameCol] = useState<number>(0);
  const [emailCol, setEmailCol] = useState<number>(1);
  const [csvNotice, setCsvNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedActivityId && activities[0]) {
      setSelectedActivityId(activities[0].id);
    }
  }, [activities, selectedActivityId]);

  useEffect(() => {
    setPendingCsv(null);
    setCsvNotice(null);
  }, [selectedActivityId]);

  const {
    poolState,
    isSpinning,
    displayCandidate,
    lastWinner,
    confettiPieces,
    spin,
    markAbsentAndRespin,
    resetPool,
    setNewPool,
  } = useStageSpinner(eventId, selectedActivityId);

  const applyCsvRows = (parsed: ParsedCsv, nIdx: number, eIdx: number) => {
    const participants = buildPoolFromCsv(parsed, nIdx, eIdx);
    setNewPool(participants);
    setCsvNotice(
      `Imported ${participants.length} unique participants (${parsed.rows.length} CSV rows).`
    );
  };

  const handleCsvUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseCsv(text);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setCsvNotice('CSV file appears empty or invalid.');
        return;
      }
      const detected = detectNameAndEmailColumns(parsed.headers, parsed.rows);
      setPendingCsv(parsed);
      setNameCol(detected.nameIndex);
      setEmailCol(detected.emailIndex);
      applyCsvRows(parsed, detected.nameIndex, detected.emailIndex);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const selectedActivity = activities.find((a) => a.id === selectedActivityId);

  return (
    <section className="flex flex-col gap-gutter-lg no-print">
      {/* Pool Selector & CSV Import */}
      <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md flex-wrap">
          <div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              // LIVE STAGE DRAW
            </span>
            <h2 className="font-headline text-headline-lg-mobile">Stage Raffle Spinner</h2>
          </div>

          <div className="flex items-center gap-gutter-sm flex-wrap">
            <label className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm cursor-pointer">
              <input
                type="checkbox"
                checked={maskEmails}
                onChange={(e) => setMaskEmails(e.target.checked)}
                className="rounded border-light-outline text-google-blue focus:ring-google-blue"
              />
              <span>Mask Emails (Projector Safe)</span>
            </label>

            <label className="cursor-pointer inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main font-label text-label-sm">
              <span className="material-symbols-outlined text-[18px]">upload_file</span>
              <span>Import Google Forms CSV</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-end">
          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>Select Activity / Draw Pool</span>
            <select
              value={selectedActivityId}
              onChange={(e) => setSelectedActivityId(e.target.value)}
              className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-gutter-md py-gutter-sm font-body text-body-sm"
            >
              {activities.map((act) => (
                <option key={act.id} value={act.id}>
                  [{act.type.toUpperCase()}] {act.title} — {act.prize}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-gutter-sm flex-wrap">
            <span className="font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop tabular-nums">
              Remaining Pool: {poolState.pool.length}
            </span>
            <span className="font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break tabular-nums">
              Winners: {poolState.winners.length}
            </span>
            {poolState.absent.length > 0 && (
              <span className="font-mono text-mono-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle tabular-nums">
                Absent: {poolState.absent.length}
              </span>
            )}
          </div>
        </div>

        {pendingCsv && pendingCsv.headers.length > 0 && (
          <div className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container flex items-end gap-gutter-md flex-wrap">
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Name Column</span>
              <select
                value={nameCol}
                onChange={(e) => {
                  const nextName = Number(e.target.value);
                  setNameCol(nextName);
                  applyCsvRows(pendingCsv, nextName, emailCol);
                }}
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-1 font-mono text-mono-sm"
              >
                {pendingCsv.headers.map((h, idx) => (
                  <option key={idx} value={idx}>
                    {h || `Column ${idx + 1}`}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Email Column (Deduplicate)</span>
              <select
                value={emailCol}
                onChange={(e) => {
                  const nextEmail = Number(e.target.value);
                  setEmailCol(nextEmail);
                  applyCsvRows(pendingCsv, nameCol, nextEmail);
                }}
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-1 font-mono text-mono-sm"
              >
                {pendingCsv.headers.map((h, idx) => (
                  <option key={idx} value={idx}>
                    {h || `Column ${idx + 1}`}
                  </option>
                ))}
              </select>
            </label>

            {csvNotice && (
              <span className="font-mono text-mono-sm text-google-green">{csvNotice}</span>
            )}
          </div>
        )}
      </div>

      {/* Projector Stage Display */}
      <div className="relative overflow-hidden rounded-xl border-[2px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-xl shadow-[4px_4px_0px_#1E1E1E] dark:shadow-none flex flex-col items-center text-center gap-gutter-lg">
        {confettiPieces.length > 0 && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
            {confettiPieces.map((piece) => (
              <span
                key={piece.id}
                style={{
                  left: `${piece.left}%`,
                  backgroundColor: piece.color,
                  width: `${piece.size}px`,
                  height: `${piece.size}px`,
                  animationDelay: `${piece.delay}s`,
                }}
                className="absolute -top-4 rounded-sm animate-bounce"
              />
            ))}
          </div>
        )}

        <span className="font-mono text-mono-sm px-gutter-md py-0.5 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break">
          {selectedActivity?.title ?? 'Select an activity'} • {selectedActivity?.prize ?? ''}
        </span>

        <div className="w-full max-w-xl min-h-[140px] rounded-xl border-[2px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container p-gutter-xl flex flex-col items-center justify-center gap-gutter-xs">
          {displayCandidate ? (
            <>
              <span className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                {displayCandidate.name}
              </span>
              {displayCandidate.email && (
                <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {maskEmails ? maskEmail(displayCandidate.email) : displayCandidate.email}
                </span>
              )}
            </>
          ) : (
            <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {poolState.pool.length > 0
                ? 'Press SPIN to pick a winner!'
                : 'Import a CSV file above to load participants.'}
            </span>
          )}
        </div>

        <div className="flex items-center justify-center gap-gutter-md flex-wrap">
          <button
            type="button"
            disabled={isSpinning || poolState.pool.length === 0}
            onClick={spin}
            className="px-10 py-gutter-md rounded-full border-[2px] border-light-outline dark:border-dark-outline bg-google-blue text-white font-display text-headline-lg-mobile shadow-[3px_3px_0px_#1E1E1E] dark:shadow-none disabled:opacity-40 hover:opacity-95 transition-opacity"
          >
            {isSpinning ? 'SPINNING...' : 'SPIN'}
          </button>

          {lastWinner && !isSpinning && (
            <button
              type="button"
              onClick={markAbsentAndRespin}
              className="px-gutter-lg py-gutter-md rounded-full border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle font-label text-label-lg"
            >
              Absent / Re-spin
            </button>
          )}
        </div>
      </div>

      {/* Winners List & Pool Controls */}
      <div className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
          <h3 className="font-headline text-title-md">
            Winners ({poolState.winners.length})
          </h3>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              disabled={poolState.winners.length === 0}
              onClick={() => exportWinnersCsv(selectedActivity, poolState.winners)}
              className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary disabled:opacity-40 font-label text-label-sm"
            >
              Export Winners (.csv)
            </button>
            <button
              type="button"
              disabled={poolState.initialPool.length === 0 || isSpinning}
              onClick={resetPool}
              className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container disabled:opacity-40 font-label text-label-sm"
            >
              Reset Pool
            </button>
          </div>
        </div>

        {poolState.winners.length === 0 ? (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No winners drawn yet for this activity.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            {poolState.winners.map((winner, idx) => (
              <div
                key={`${winner.email}-${idx}`}
                className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop flex items-center justify-between gap-gutter-sm"
              >
                <div className="min-w-0">
                  <div className="font-title text-title-md truncate">{winner.name}</div>
                  {winner.email && (
                    <div className="font-mono text-mono-sm truncate">
                      {maskEmails ? maskEmail(winner.email) : winner.email}
                    </div>
                  )}
                </div>
                <span className="material-symbols-outlined text-[22px] shrink-0">
                  emoji_events
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

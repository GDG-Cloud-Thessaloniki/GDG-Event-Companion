import { Activity } from '../types/event';
import { detectNameAndEmailColumns, parseCsv, ParsedCsv } from './csv';
import { getNamespacedKey, readStorage, writeStorage } from './storage';

export interface Participant {
  name: string;
  email: string;
}

export interface PoolState {
  initialPool: Participant[];
  pool: Participant[];
  winners: Participant[];
  absent: Participant[];
}

export const EMPTY_POOL: PoolState = {
  initialPool: [],
  pool: [],
  winners: [],
  absent: [],
};

export function getSpinnerStorageKey(eventId: string, activityId: string): string {
  return getNamespacedKey(eventId, `spinner_${activityId}`);
}

export function loadPoolState(eventId: string, activityId: string): PoolState {
  if (!eventId || !activityId) return EMPTY_POOL;
  return readStorage<PoolState>(getSpinnerStorageKey(eventId, activityId), EMPTY_POOL);
}

export function savePoolState(
  eventId: string,
  activityId: string,
  state: PoolState
): void {
  if (!eventId || !activityId) return;
  writeStorage(getSpinnerStorageKey(eventId, activityId), state);
}

export function buildPoolFromCsv(
  parsed: ParsedCsv,
  nameCol: number,
  emailCol: number
): Participant[] {
  const seenEmails = new Set<string>();
  const participants: Participant[] = [];

  for (const row of parsed.rows) {
    const rawName = (row[nameCol] ?? '').trim();
    const rawEmail = (row[emailCol] ?? '').trim();
    if (!rawName && !rawEmail) continue;

    const emailKey = rawEmail.toLowerCase();
    if (emailKey) {
      if (seenEmails.has(emailKey)) continue;
      seenEmails.add(emailKey);
    }

    participants.push({
      name: rawName || rawEmail,
      email: rawEmail,
    });
  }

  return participants;
}

export function importCsvTextToPool(text: string): {
  parsed: ParsedCsv;
  nameCol: number;
  emailCol: number;
  participants: Participant[];
} {
  const parsed = parseCsv(text);
  const detected = detectNameAndEmailColumns(parsed.headers, parsed.rows);
  const participants = buildPoolFromCsv(parsed, detected.nameIndex, detected.emailIndex);
  return {
    parsed,
    nameCol: detected.nameIndex,
    emailCol: detected.emailIndex,
    participants,
  };
}

export function exportWinnersCsv(
  activity: Activity | undefined,
  winners: Participant[]
): void {
  const header = 'Name,Email,Activity\n';
  const body = winners
    .map(
      (w) =>
        `"${w.name.replace(/"/g, '""')}","${w.email.replace(/"/g, '""')}","${(
          activity?.title ?? ''
        ).replace(/"/g, '""')}"`
    )
    .join('\n');
  const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${activity?.id || 'raffle'}-winners.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

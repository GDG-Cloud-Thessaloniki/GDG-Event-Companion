import { DemoTimeConfig, Session } from '../types/event';

export type SessionTimeStatus = 'live' | 'past' | 'upcoming';

export interface SessionStatusInfo {
  status: SessionTimeStatus;
  remainingMinutes: number;
  progressPercent: number;
}

export function parseTimeToMinutes(timeStr: string): number {
  const [hoursStr, minsStr] = timeStr.split(':');
  const hours = Number(hoursStr);
  const mins = Number(minsStr);
  if (Number.isNaN(hours) || Number.isNaN(mins)) return 0;
  return hours * 60 + mins;
}

export function formatDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0m';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function formatEventDateLabel(dateStr: string): string {
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return `// ${dateStr}`;
  }
  const month = parsed.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const day = String(parsed.getDate()).padStart(2, '0');
  return `// DAY 01 • ${month} ${day}`;
}

function getZonedDateAndMinutes(
  now: Date,
  timezone = 'Europe/Athens'
): { dateStr: string; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value ?? '00';

    const year = get('year');
    const month = get('month');
    const day = get('day');
    const hourRaw = Number(get('hour'));
    const hour = hourRaw === 24 ? 0 : hourRaw;
    const minute = Number(get('minute'));

    return {
      dateStr: `${year}-${month}-${day}`,
      minutes: hour * 60 + minute,
    };
  } catch {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return {
      dateStr: `${year}-${month}-${day}`,
      minutes: now.getHours() * 60 + now.getMinutes(),
    };
  }
}

export function getEffectiveMinutes(
  eventDate: string,
  now: Date,
  demoTime: DemoTimeConfig,
  timezone = 'Europe/Athens'
): number | null {
  if (demoTime.enabled) {
    return parseTimeToMinutes(demoTime.time);
  }
  const zoned = getZonedDateAndMinutes(now, timezone);
  if (zoned.dateStr !== eventDate) {
    return null;
  }
  return zoned.minutes;
}

export function getSessionStatus(
  session: Session,
  eventDate: string,
  now: Date,
  demoTime: DemoTimeConfig,
  timezone = 'Europe/Athens'
): SessionStatusInfo {
  const start = parseTimeToMinutes(session.startTime);
  const end = parseTimeToMinutes(session.endTime);

  if (demoTime.enabled) {
    const current = parseTimeToMinutes(demoTime.time);
    if (current >= start && current < end) {
      const total = Math.max(1, end - start);
      const elapsed = current - start;
      return {
        status: 'live',
        remainingMinutes: Math.max(1, end - current),
        progressPercent: Math.min(100, Math.max(0, Math.round((elapsed / total) * 100))),
      };
    }
    if (current >= end) {
      return { status: 'past', remainingMinutes: 0, progressPercent: 100 };
    }
    return { status: 'upcoming', remainingMinutes: end - start, progressPercent: 0 };
  }

  const zoned = getZonedDateAndMinutes(now, timezone);
  if (zoned.dateStr > eventDate) {
    return { status: 'past', remainingMinutes: 0, progressPercent: 100 };
  }
  if (zoned.dateStr < eventDate) {
    return { status: 'upcoming', remainingMinutes: end - start, progressPercent: 0 };
  }

  const current = zoned.minutes;
  if (current >= start && current < end) {
    const total = Math.max(1, end - start);
    const elapsed = current - start;
    return {
      status: 'live',
      remainingMinutes: Math.max(1, end - current),
      progressPercent: Math.min(100, Math.max(0, Math.round((elapsed / total) * 100))),
    };
  }
  if (current >= end) {
    return { status: 'past', remainingMinutes: 0, progressPercent: 100 };
  }
  return { status: 'upcoming', remainingMinutes: end - start, progressPercent: 0 };
}

export function isSessionLive(
  session: Session,
  eventDate: string,
  now: Date,
  demoTime: DemoTimeConfig,
  timezone = 'Europe/Athens'
): boolean {
  return getSessionStatus(session, eventDate, now, demoTime, timezone).status === 'live';
}

export interface ConflictSummary {
  conflictingIds: Set<string>;
  messages: string[];
}

export function detectAgendaConflicts(sessions: Session[]): ConflictSummary {
  const conflictingIds = new Set<string>();
  const messages: string[] = [];
  const sorted = [...sessions].sort(
    (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
  );

  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    const aStart = parseTimeToMinutes(a.startTime);
    const aEnd = parseTimeToMinutes(a.endTime);

    for (let j = i + 1; j < sorted.length; j++) {
      const b = sorted[j];
      const bStart = parseTimeToMinutes(b.startTime);
      const bEnd = parseTimeToMinutes(b.endTime);

      if (bStart < aEnd && aStart < bEnd) {
        conflictingIds.add(a.id);
        conflictingIds.add(b.id);
        const overlapStart = aStart > bStart ? a.startTime : b.startTime;
        const overlapEnd = aEnd < bEnd ? a.endTime : b.endTime;
        const msg = `Sessions overlap between ${overlapStart} and ${overlapEnd}.`;
        if (!messages.includes(msg)) {
          messages.push(msg);
        }
      }
    }
  }

  return { conflictingIds, messages };
}

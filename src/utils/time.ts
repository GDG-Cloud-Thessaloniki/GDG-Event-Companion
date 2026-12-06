import { DemoTimeConfig, Session } from '../types/event';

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

export function getEffectiveMinutes(
  eventDate: string,
  now: Date,
  demoTime: DemoTimeConfig
): number | null {
  if (demoTime.enabled) {
    return parseTimeToMinutes(demoTime.time);
  }
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;
  if (todayStr !== eventDate) {
    return null;
  }
  return now.getHours() * 60 + now.getMinutes();
}

export function isSessionLive(
  session: Session,
  eventDate: string,
  now: Date,
  demoTime: DemoTimeConfig
): boolean {
  const currentMinutes = getEffectiveMinutes(eventDate, now, demoTime);
  if (currentMinutes === null) return false;
  const start = parseTimeToMinutes(session.startTime);
  const end = parseTimeToMinutes(session.endTime);
  return currentMinutes >= start && currentMinutes < end;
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

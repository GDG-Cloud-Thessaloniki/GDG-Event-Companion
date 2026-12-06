import { EventData, Session } from '../types/event';

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function toIcsDateTime(dateStr: string, timeStr: string): string {
  const cleanDate = dateStr.replace(/-/g, '');
  const [h, m] = timeStr.split(':');
  return `${cleanDate}T${h.padStart(2, '0')}${m.padStart(2, '0')}00`;
}

export function generateIcsContent(event: EventData, sessions: Session[]): string {
  const roomMap = new Map(event.rooms.map((r) => [r.id, r.name]));
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GDG Event Companion//My Agenda//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`${event.eventName} ${event.eventYear} - My Agenda`)}`,
  ];

  for (const session of sessions) {
    const roomName = roomMap.get(session.roomId) ?? event.location;
    const speakersLine =
      session.speakers.length > 0
        ? `Speakers: ${session.speakers.map((s) => `${s.name} (${s.role})`).join(', ')}\\n\\n`
        : '';

    lines.push(
      'BEGIN:VEVENT',
      `UID:${session.id}@${event.eventId}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toIcsDateTime(event.date, session.startTime)}`,
      `DTEND:${toIcsDateTime(event.date, session.endTime)}`,
      `SUMMARY:${escapeIcsText(session.title)}`,
      `LOCATION:${escapeIcsText(`${event.location} - ${roomName}`)}`,
      `DESCRIPTION:${speakersLine}${escapeIcsText(session.abstract)}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(event: EventData, sessions: Session[]): void {
  const content = generateIcsContent(event, sessions);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${event.eventId}-my-agenda.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

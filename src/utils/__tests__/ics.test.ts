import { describe, expect, it } from 'vitest';
import { generateIcsContent } from '../ics';
import { EventData } from '../../types/event';

describe('ics generator', () => {
  it('generates valid VCALENDAR with VEVENT entries', () => {
    const mockEvent: EventData = {
      eventId: 'devfest-2026',
      eventName: 'DevFest',
      eventYear: '2026',
      chapterName: 'GDG Cloud Thessaloniki',
      location: 'OK!Thess',
      date: '2026-12-12',
      themePreset: 'devfest',
      info: {
        description: '',
        venueName: 'OK!Thess',
        venueAddress: 'Komotinis 2',
        codeOfConduct: '',
        organizers: [],
      },
      rooms: [{ id: 'main', name: 'Main Hall', shortCode: 'HALL A' }],
      sessions: [
        {
          id: 's1',
          roomId: 'main',
          startTime: '10:30',
          endTime: '11:15',
          durationMinutes: 45,
          title: 'Opening Keynote, Part 1',
          type: 'keynote',
          speakers: [{ name: 'Dimitris', role: 'Lead', company: 'GDG' }],
          abstract: 'Welcome!',
          tags: [],
        },
      ],
    };

    const ics = generateIcsContent(mockEvent, mockEvent.sessions);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART:20261212T103000');
    expect(ics).toContain('DTEND:20261212T111500');
    expect(ics).toContain('SUMMARY:Opening Keynote\\, Part 1');
    expect(ics).toContain('LOCATION:OK!Thess - Main Hall');
    expect(ics).toContain('END:VCALENDAR');
  });
});

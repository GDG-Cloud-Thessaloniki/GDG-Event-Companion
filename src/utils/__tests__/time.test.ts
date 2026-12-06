import { describe, expect, it } from 'vitest';
import { detectAgendaConflicts, formatDuration, getSessionStatus } from '../time';
import { Session } from '../../types/event';

const makeSession = (
  id: string,
  startTime: string,
  endTime: string,
  roomId = 'main'
): Session => ({
  id,
  roomId,
  startTime,
  endTime,
  durationMinutes: 45,
  title: `Session ${id}`,
  type: 'talk',
  speakers: [],
  abstract: '',
  tags: [],
});

describe('time utilities', () => {
  it('formats durations cleanly', () => {
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(225)).toBe('3h 45m');
  });

  it('computes live, past, and upcoming status in demo mode', () => {
    const s = makeSession('s1', '11:00', '12:00');
    const live = getSessionStatus(s, '2026-12-12', new Date(), {
      enabled: true,
      time: '11:15',
    });
    expect(live.status).toBe('live');
    expect(live.remainingMinutes).toBe(45);
    expect(live.progressPercent).toBe(25);

    const past = getSessionStatus(s, '2026-12-12', new Date(), {
      enabled: true,
      time: '12:00',
    });
    expect(past.status).toBe('past');

    const upcoming = getSessionStatus(s, '2026-12-12', new Date(), {
      enabled: true,
      time: '10:30',
    });
    expect(upcoming.status).toBe('upcoming');
  });

  it('detects overlapping agenda sessions', () => {
    const s1 = makeSession('s1', '10:45', '11:30', 'main');
    const s2 = makeSession('s2', '11:00', '12:15', 'workshop1');
    const s3 = makeSession('s3', '13:00', '13:45', 'main');

    const conflicts = detectAgendaConflicts([s1, s2, s3]);
    expect(conflicts.conflictingIds.has('s1')).toBe(true);
    expect(conflicts.conflictingIds.has('s2')).toBe(true);
    expect(conflicts.conflictingIds.has('s3')).toBe(false);
    expect(conflicts.messages).toContain('Sessions overlap between 11:00 and 11:30.');
  });
});

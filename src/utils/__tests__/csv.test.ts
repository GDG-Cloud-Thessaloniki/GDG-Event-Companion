import { describe, expect, it } from 'vitest';
import { detectNameAndEmailColumns, maskEmail, parseCsv } from '../csv';

describe('csv utilities', () => {
  it('parses quoted fields, commas inside quotes, and Greek headers', () => {
    const input =
      '\uFEFFTimestamp,"Ονοματεπώνυμο","Email Address"\n' +
      '2026-12-12,"Παπαδοπούλου, Ελένη","eleni@example.com"\n' +
      '2026-12-12,"Nikos ""The Dev"" Georgiou","nikos@example.com"\n';

    const parsed = parseCsv(input);
    expect(parsed.headers).toEqual(['Timestamp', 'Ονοματεπώνυμο', 'Email Address']);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0][1]).toBe('Παπαδοπούλου, Ελένη');
    expect(parsed.rows[1][1]).toBe('Nikos "The Dev" Georgiou');

    const cols = detectNameAndEmailColumns(parsed.headers);
    expect(cols).toEqual({ nameIndex: 1, emailIndex: 2 });
  });

  it('masks email addresses for projector privacy', () => {
    expect(maskEmail('eleni.papadopoulou@gdg.gr')).toBe('el****************@gdg.gr');
    expect(maskEmail('ab@x.io')).toBe('ab***@x.io');
  });
});

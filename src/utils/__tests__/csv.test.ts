import { describe, expect, it } from 'vitest';
import { detectNameAndEmailColumns, maskEmail, parseCsv } from '../csv';

describe('csv utilities', () => {
  it('parses quoted fields and detects columns language-agnostically', () => {
    const input =
      '\uFEFFΧρονική σήμανση,"Συμμετέχων","Quiz Score","Επικοινωνία"\n' +
      '2026-12-12,"Παπαδοπούλου, Ελένη","5/5","eleni@example.com"\n' +
      '2026-12-12,"Nikos ""The Dev"" Georgiou","4/5","nikos@example.com"\n';

    const parsed = parseCsv(input);
    expect(parsed.headers).toEqual([
      'Χρονική σήμανση',
      'Συμμετέχων',
      'Quiz Score',
      'Επικοινωνία',
    ]);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0][1]).toBe('Παπαδοπούλου, Ελένη');
    expect(parsed.rows[1][1]).toBe('Nikos "The Dev" Georgiou');

    const cols = detectNameAndEmailColumns(parsed.headers, parsed.rows);
    expect(cols).toEqual({ nameIndex: 1, emailIndex: 3 });
  });

  it('masks email addresses for projector privacy', () => {
    expect(maskEmail('eleni.papadopoulou@gdg.gr')).toBe('el****************@gdg.gr');
    expect(maskEmail('ab@x.io')).toBe('ab***@x.io');
  });
});

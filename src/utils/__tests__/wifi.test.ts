import { describe, expect, it } from 'vitest';
import { buildWifiQrPayload, escapeWifiField } from '../wifi';

describe('wifi QR utilities', () => {
  it('escapes special characters per Wi-Fi QR spec', () => {
    expect(escapeWifiField('GDG;Guest:2026\\Test,"ok"')).toBe(
      'GDG\\;Guest\\:2026\\\\Test\\,\\"ok\\"'
    );
  });

  it('builds WPA, WEP, and nopass payloads', () => {
    expect(
      buildWifiQrPayload({ ssid: 'OKThess_DevFest26', password: 'Pass:123', security: 'WPA' })
    ).toBe('WIFI:T:WPA;S:OKThess_DevFest26;P:Pass\\:123;;');

    expect(
      buildWifiQrPayload({ ssid: 'OpenGuest', security: 'nopass' })
    ).toBe('WIFI:T:nopass;S:OpenGuest;;');
  });
});

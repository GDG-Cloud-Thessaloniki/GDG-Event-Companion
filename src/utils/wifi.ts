export type WifiSecurity = 'WPA' | 'WEP' | 'nopass';

export function escapeWifiField(value: string): string {
  return value.replace(/([\\;,":])/g, '\\$1');
}

export function buildWifiQrPayload(options: {
  ssid: string;
  password?: string;
  security?: WifiSecurity;
}): string {
  const security: WifiSecurity = options.security ?? 'WPA';
  const escapedSsid = escapeWifiField(options.ssid);

  if (security === 'nopass') {
    return `WIFI:T:nopass;S:${escapedSsid};;`;
  }

  const escapedPass = escapeWifiField(options.password ?? '');
  return `WIFI:T:${security};S:${escapedSsid};P:${escapedPass};;`;
}

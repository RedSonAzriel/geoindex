// Height of the sun above the horizon and its direction from north, in degrees. Good to about a degree.
export function sun(date, lat, lon) {
  const R = Math.PI / 180, n = date.getTime() / 86400000 + 2440587.5 - 2451545, g = (357.529 + 0.98560028 * n) * R, L = 280.459 + 0.98564736 * n, l = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = 23.439 * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), H = ((280.46061837 + 360.98564736629 * n + lon) * R - ra), p = lat * R;
  const up = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(p) - Math.sin(p) * Math.cos(H));
  return { up: up / R, az: (az / R + 360) % 360 };
}

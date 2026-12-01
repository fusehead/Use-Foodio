/**
 * Turn what a person pastes into map coordinates: "24.1345, 90.7167", or a normal Google Maps link
 * (.../@24.1345,90.7167,17z  or  ...?q=24.1345,90.7167  or  ...!3d24.1345!4d90.7167).
 * Short links (maps.app.goo.gl) hide the coordinates, so open them in the browser first and copy the long address.
 */
export interface LatLngPt {
  lat: number;
  lng: number;
}

// Bangladesh sits roughly between 20.5-26.7 N and 88-92.7 E. Anything else is almost surely a typo.
export function isInBangladesh(p: LatLngPt): boolean {
  return p.lat >= 20.4 && p.lat <= 26.8 && p.lng >= 87.9 && p.lng <= 92.8;
}

export function parseLatLng(input: string): LatLngPt | null {
  const t = (input || '').trim();
  if (!t) return null;
  const pats = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|query|center)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/,
    /^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$/,
  ];
  for (const re of pats) {
    const m = t.match(re);
    if (m) {
      const p = { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };
      if (Number.isFinite(p.lat) && Number.isFinite(p.lng) && isInBangladesh(p)) return p;
    }
  }
  return null;
}

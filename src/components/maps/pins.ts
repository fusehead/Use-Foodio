import L from 'leaflet';

export type PinKind = 'restaurant' | 'customer' | 'rider';

const COLOR: Record<PinKind, string> = {
  restaurant: '#FF3B14',
  customer: '#111111',
  rider: '#0EA5E9',
};

// 24x24 line icons (drawn white inside the pin)
const GLYPH: Record<PinKind, string> = {
  restaurant:
    '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 12.5V20h13v-7.5"/><path d="M10 20v-4h4v4"/>',
  customer: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
  rider:
    '<circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 17h5l2-6h-3"/><path d="M15.5 11 14 6h-2.5"/>',
};

const esc = (s: string) =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const glyphSvg = (kind: PinKind, size: number) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GLYPH[kind]}</svg>`;

/** Name chip under a pin. Always visible (a hover tooltip never shows on a phone). The text is escaped. */
const chip = (text: string, gap = 4, above = false) =>
  text
    ? `<div style="position:absolute;left:50%;${above ? `bottom:100%;margin-bottom:${gap}px` : `top:100%;margin-top:${gap}px`};transform:translateX(-50%);white-space:nowrap;max-width:170px;overflow:hidden;text-overflow:ellipsis;background:#fff;color:#111;font:700 11px/1 system-ui,sans-serif;padding:5px 9px;border-radius:9999px;box-shadow:0 2px 8px rgba(0,0,0,.28)">${esc(text)}</div>`
    : '';

/** Teardrop SVG used by the map pins (Leaflet's CSS puts z-index:200 on every svg in the map, so the order is fixed with explicit z-index values) and by the centre pin of the location picker. */
export const pinShapeHtml = (kind: PinKind) =>
  `<div style="position:relative;width:36px;height:46px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))">
    <svg width="36" height="46" viewBox="0 0 36 46" style="position:absolute;inset:0;z-index:0"><path d="M18 45C18 45 3 29.5 3 17.5a15 15 0 1 1 30 0C33 29.5 18 45 18 45z" fill="${COLOR[kind]}" stroke="#fff" stroke-width="2.5"/></svg>
    <div style="position:absolute;left:9px;top:8px;z-index:1">${glyphSvg(kind, 18)}</div>
  </div>`;

/** Marker icon. Restaurant / customer = teardrop pin (tip on the spot). Rider = round badge with a heading arrow (class "hd"). */
export function pinIcon(kind: PinKind, label = ''): L.DivIcon {
  if (kind === 'rider') {
    return L.divIcon({
      className: '',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      html: `<div style="position:relative;width:40px;height:40px">
        <span style="position:absolute;inset:-8px;border-radius:9999px;background:${COLOR.rider};opacity:.25;animation:foodioPulse 1.8s ease-out infinite"></span>
        <span class="hd" style="position:absolute;inset:-13px;opacity:0;transition:transform .6s ease,opacity .3s;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))"><span style="position:absolute;left:50%;top:0;margin-left:-7px;width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-bottom:10px solid ${COLOR.rider}"></span></span>
        <div style="position:relative;width:40px;height:40px;border-radius:9999px;background:${COLOR.rider};border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center">${glyphSvg('rider', 22)}</div>
        ${chip(label, 16, true)}
      </div>`,
    });
  }
  return L.divIcon({
    className: '',
    iconSize: [36, 46],
    iconAnchor: [18, 45],
    html: `<div style="position:relative;width:36px;height:46px">${pinShapeHtml(kind)}${chip(label)}</div>`,
  });
}

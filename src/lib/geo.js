import { forward, toPoint } from 'mgrs/dist/mgrs.esm.js';

export function toMGRS(lat, lon, digits = 5) {
  try {
    const raw = forward([lon, lat], digits);
    return formatMGRS(raw);
  } catch {
    return '';
  }
}

export function formatMGRS(raw) {
  const s = String(raw).replace(/\s+/g, '').toUpperCase();
  const m = s.match(/^(\d{1,2}[C-X])([A-Z]{2})(\d*)$/);
  if (!m) return raw;
  const digits = m[3];
  const half = digits.length / 2;
  return `${m[1]} ${m[2]} ${digits.slice(0, half)} ${digits.slice(half)}`.trim();
}

// Priima: pilną MGRS ("35U LA 80916 30589"), be zonos ("LA 80916 30589"),
// trumpą nuorodą ("809 305", "8091 3058", "80916 30589") arba "54.409094, 25.165173".
// Trūkstama zona ir 100 km kvadratas imami iš ctx (pvz. žemėlapio centro).
export function parseCoord(text, ctx) {
  const t = String(text || '').trim();
  if (!t) return null;
  const dec = t.match(/^(-?\d{1,2}[.,]\d+)\s*[,; ]\s*(-?\d{1,3}[.,]\d+)$/);
  if (dec) {
    const lat = parseFloat(dec[1].replace(',', '.'));
    const lon = parseFloat(dec[2].replace(',', '.'));
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon };
  }
  let compact = t.replace(/\s+/g, '').toUpperCase();
  const ref = ctx ? String(forwardSafe(ctx.lon, ctx.lat)).replace(/\s+/g, '') : '';
  const refM = ref.match(/^(\d{1,2}[C-X])([A-Z]{2})/);
  if (/^[A-Z]{2}\d+$/.test(compact) && refM) compact = refM[1] + compact;
  else if (/^\d+$/.test(compact) && refM) {
    // trumpa nuoroda be raidžių: jei įvesta skaitmenų mažiau nei 10, papildome nuliais iki metrų
    if (compact.length % 2) return null;
    compact = refM[1] + refM[2] + compact;
  }
  if (!/^\d{1,2}[C-X][A-Z]{2}\d{2,10}$/.test(compact) || compact.replace(/^\d{1,2}[C-X][A-Z]{2}/, '').length % 2) return null;
  try {
    const [lon, lat] = toPoint(compact);
    return { lat, lon };
  } catch {
    return null;
  }
}

function forwardSafe(lon, lat) {
  try {
    return forward([lon, lat], 5);
  } catch {
    return '';
  }
}

const R = 6371008.8;
const rad = (d) => (d * Math.PI) / 180;

export function distance(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function bearing(a, b) {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export const toMils = (deg) => Math.round((deg / 360) * 6400) % 6400;

// Tinklelio (UTM) krypčiai: meridianų suartėjimo kampas zonoje (laipsniais, + į rytus nuo ašinio meridiano)
export function gridConvergence(lat, lon) {
  const zone = Math.floor((lon + 180) / 6) + 1;
  const cm = zone * 6 - 183;
  return (Math.atan(Math.tan(rad(lon - cm)) * Math.sin(rad(lat))) * 180) / Math.PI;
}

// Tinklelio azimutas (kaip matuojama žemėlapyje), laipsniais
export const gridBearing = (a, b) => (bearing(a, b) - gridConvergence(a.lat, a.lon) + 360) % 360;

export const mils4 = (deg) => String(Math.round(((deg / 360) * 6400) / 10) * 10 % 6400).padStart(4, '0');

// Ugnies perkėlimas nuo žinomo taško (SHIFT): kryptis stebėtojas→taikinys, kairėn/dešinėn ir toliau/arčiau
export function shiftFrom(observer, known, target) {
  const az = gridBearing(observer, target);
  const t = rad(az);
  const m = (p) => ({ x: (p.lon - known.lon) * 111320 * Math.cos(rad(known.lat)), y: (p.lat - known.lat) * 110574 });
  const v = m(target);
  // sukame į tinklelio sistemą (suartėjimo kampu), kad sutaptų su azimutu
  const g = rad(gridConvergence(known.lat, known.lon));
  const gx = v.x * Math.cos(g) - v.y * Math.sin(g);
  const gy = v.x * Math.sin(g) + v.y * Math.cos(g);
  const along = gx * Math.sin(t) + gy * Math.cos(t);
  const right = gx * Math.cos(t) - gy * Math.sin(t);
  const r10 = (n) => Math.round(Math.abs(n) / 10) * 10;
  return {
    dir: mils4(az),
    lr: r10(right) ? `${right > 0 ? 'right' : 'left'} ${r10(right)}` : '',
    ap: r10(along) ? `${along > 0 ? 'add' : 'drop'} ${r10(along)}` : ''
  };
}

export function fmtDist(m) {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(m < 10000 ? 2 : 1)} km`;
}

const MONTHS = ['SAU', 'VAS', 'KOV', 'BAL', 'GEG', 'BIR', 'LIE', 'RGP', 'RGS', 'SPA', 'LAP', 'GRD'];
const ZONES = { 0: 'Z', 1: 'A', 2: 'B', 3: 'C', 4: 'D' };

export function zoneLetter(date = new Date()) {
  const off = -date.getTimezoneOffset() / 60;
  return ZONES[off] || 'J';
}

const pad = (n) => String(n).padStart(2, '0');

// 11 1000C SPA26
export function toDTG(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d)) return '';
  return `${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}${zoneLetter(d)} ${MONTHS[d.getMonth()]}${String(d.getFullYear()).slice(2)}`;
}

// DDHHMM (SALUTE T eilutei)
export const toDDHHMM = (d = new Date()) => `${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}`;

export const hhmm = (d) => {
  const x = d instanceof Date ? d : new Date(d);
  return isNaN(x) ? '' : `${pad(x.getHours())}${pad(x.getMinutes())}`;
};

export function fmtCountdown(ms) {
  const neg = ms < 0;
  let s = Math.abs(Math.round(ms / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60);
  const txt = d ? `${d} d. ${h} val.` : h ? `${h} val. ${pad(m)} min.` : `${m} min.`;
  return neg ? `prieš ${txt}` : `po ${txt}`;
}

export function bboxOf(points) {
  if (!points.length) return null;
  let s = 90, w = 180, n = -90, e = -180;
  for (const p of points) {
    s = Math.min(s, p.lat); n = Math.max(n, p.lat);
    w = Math.min(w, p.lon); e = Math.max(e, p.lon);
  }
  return [[s, w], [n, e]];
}

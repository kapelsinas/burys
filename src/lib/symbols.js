// Taktiniai ženklai žemėlapiui (supaprastinti, pagal NATO APP-6 principus:
// savi – mėlyna, priešas – raudona, medicina – žalia, ugnis – oranžinė, valdymo priemonės – juoda).
import L from 'leaflet';
import { bearing } from './geo.js';

export const LAYERS = {
  bendras: 'Bendras',
  linijos: 'Valdymo linijos',
  zvalgyba: 'Žvalgyba',
  priesas: 'Priešas',
  ugnis: 'Ugnis (NU)',
  logistika: 'Logistika / MED'
};

const BLUE = '#1f6feb';
const RED = '#d32f2f';
const GREEN = '#2e7d32';
const ORANGE = '#ef6c00';
const PURPLE = '#8e24aa';
const BLACK = '#111111';

// geom: point | line | area
export const KINDS = {
  // ---- taškai ----
  OBJ: { geom: 'point', label: 'Objektas', layer: 'bendras', color: BLACK },
  OWN: { geom: 'point', label: 'Sava pozicija / padalinys', layer: 'bendras', color: BLUE },
  BVG: { geom: 'point', label: 'Vadavietė (BVG)', layer: 'bendras', color: BLUE },
  SP: { geom: 'point', label: 'Stebėjimo postas (SP)', layer: 'bendras', color: BLUE },
  KT: { geom: 'point', label: 'Kontrolinis taškas', layer: 'bendras', color: BLACK },
  RP: { geom: 'point', label: 'Susitikimo taškas (RP / ORP)', layer: 'bendras', color: BLACK },
  CCP: { geom: 'point', label: 'Sužeistųjų surinkimas (CCP)', layer: 'logistika', color: GREEN },
  LOG: { geom: 'point', label: 'Aprūpinimo taškas', layer: 'logistika', color: GREEN },
  NU: { geom: 'point', label: 'NU taikinys', layer: 'ugnis', color: ORANGE },
  ENY: { geom: 'point', label: 'Priešo pozicija', layer: 'priesas', color: RED },
  KLI: { geom: 'point', label: 'Kliūtis / minos', layer: 'priesas', color: RED },
  PT: { geom: 'point', label: 'Kitas taškas', layer: 'bendras', color: '#546e7a' },
  // ---- linijos ----
  KONT: { geom: 'line', label: 'Kontaktinė linija', layer: 'linijos', color: BLACK, style: { weight: 5 } },
  PL: { geom: 'line', label: 'Fazinė linija (PL)', layer: 'linijos', color: BLACK, style: { weight: 3 } },
  LD: { geom: 'line', label: 'Puolimo pradžios linija (LD)', layer: 'linijos', color: BLACK, style: { weight: 3 } },
  LOA: { geom: 'line', label: 'Puolimo riba (LOA)', layer: 'linijos', color: BLACK, style: { weight: 3, dashArray: '18 6' } },
  RIBA: { geom: 'line', label: 'Riba (tarp padalinių)', layer: 'linijos', color: BLACK, style: { weight: 2, dashArray: '14 6 3 6' } },
  ZYG: { geom: 'line', label: 'Žygio maršrutas', layer: 'bendras', color: BLUE, style: { weight: 3 }, arrow: true },
  ZV: { geom: 'line', label: 'Žvalgybos maršrutas', layer: 'zvalgyba', color: PURPLE, style: { weight: 3, dashArray: '8 6' }, arrow: true },
  ASIS: { geom: 'line', label: 'Atakos ašis / kryptis', layer: 'bendras', color: BLUE, style: { weight: 7, opacity: 0.65 }, arrow: true },
  ENYK: { geom: 'line', label: 'Priešo judėjimo kryptis', layer: 'priesas', color: RED, style: { weight: 3, dashArray: '10 6' }, arrow: true },
  KLIL: { geom: 'line', label: 'Kliūčių linija (vielos, minos)', layer: 'priesas', color: RED, style: { weight: 5, dashArray: '1 9', lineCap: 'round' } },
  // ---- zonos ----
  AO: { geom: 'area', label: 'Operacijų rajonas (OR)', layer: 'linijos', color: BLACK, style: { weight: 3, fillOpacity: 0.02 } },
  OBJZ: { geom: 'area', label: 'Objekto zona', layer: 'bendras', color: BLACK, style: { weight: 2, fillOpacity: 0.08 } },
  SR: { geom: 'area', label: 'Susitelkimo rajonas', layer: 'bendras', color: BLUE, style: { weight: 2, dashArray: '8 5', fillOpacity: 0.08 } },
  SEKT: { geom: 'area', label: 'Sektorius / pozicija', layer: 'bendras', color: BLUE, style: { weight: 2, fillOpacity: 0.12 } },
  NZ: { geom: 'area', label: 'Naikinimo zona', layer: 'ugnis', color: RED, style: { weight: 2, dashArray: '6 4', fillOpacity: 0.16 } },
  ENYZ: { geom: 'area', label: 'Priešo rajonas', layer: 'priesas', color: RED, style: { weight: 2, fillOpacity: 0.12 } },
  ZONA: { geom: 'area', label: 'Kita zona', layer: 'bendras', color: '#546e7a', style: { weight: 2, fillOpacity: 0.08 } }
};

export const kindsOf = (geom) => Object.entries(KINDS).filter(([, k]) => k.geom === geom);
export const kindOf = (k) => KINDS[k] || KINDS.PT;

// Senesnių taškų suderinamumas
const LEGACY = { ENY: 'ENY', ATT: 'RP', ORP: 'RP', KT: 'PT', AO: 'AO', OBJ: 'OBJ', BVG: 'BVG', CCP: 'CCP', SP: 'SP', NU: 'NU', RP: 'KT' };
export function normKind(f) {
  if (KINDS[f.kind] && KINDS[f.kind].geom === (f.type || KINDS[f.kind].geom)) return f.kind;
  if (f.type === 'line') return 'PL';
  if (f.type === 'area') return f.kind === 'AO' ? 'AO' : 'ZONA';
  return LEGACY[f.kind] && KINDS[LEGACY[f.kind]]?.geom === 'point' ? LEGACY[f.kind] : 'PT';
}

// SVG simboliai taškams
export function pointSvg(kind, size = 30) {
  const k = kindOf(kind);
  const c = k.color;
  const s = size;
  const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 30 30">${inner}</svg>`;
  const halo = 'stroke="#fff" stroke-width="5" stroke-linejoin="round" fill="none"';
  switch (kind) {
    case 'OBJ':
      return wrap(`<circle cx="15" cy="15" r="11" ${halo}/><circle cx="15" cy="15" r="11" fill="rgba(255,255,255,.85)" stroke="${c}" stroke-width="3"/><circle cx="15" cy="15" r="3" fill="${c}"/>`);
    case 'OWN':
      return wrap(`<rect x="3" y="8" width="24" height="15" ${halo}/><rect x="3" y="8" width="24" height="15" fill="#a8c8ff" stroke="${c}" stroke-width="2.5"/><path d="M3 8 27 23M27 8 3 23" stroke="${c}" stroke-width="2"/>`);
    case 'BVG':
      return wrap(`<path d="M7 28V3h16l-4 5 4 5H7" ${halo}/><path d="M7 28V3" stroke="${c}" stroke-width="3"/><path d="M7 3h16l-4 5 4 5H7z" fill="#a8c8ff" stroke="${c}" stroke-width="2"/>`);
    case 'SP':
      return wrap(`<path d="M15 3 28 26H2z" ${halo}/><path d="M15 3 28 26H2z" fill="#a8c8ff" stroke="${c}" stroke-width="2.5"/><circle cx="15" cy="18" r="2.6" fill="${c}"/>`);
    case 'KT':
      return wrap(`<circle cx="15" cy="15" r="10" ${halo}/><circle cx="15" cy="15" r="10" fill="#fff" stroke="${c}" stroke-width="2.5"/><path d="M15 9v12M9 15h12" stroke="${c}" stroke-width="2"/>`);
    case 'RP':
      return wrap(`<circle cx="15" cy="15" r="11" ${halo}/><circle cx="15" cy="15" r="11" fill="#fff" stroke="${c}" stroke-width="2.5"/><circle cx="15" cy="15" r="5.5" fill="none" stroke="${c}" stroke-width="2.5"/>`);
    case 'CCP':
      return wrap(`<circle cx="15" cy="15" r="12" ${halo}/><circle cx="15" cy="15" r="12" fill="${c}" stroke="#fff" stroke-width="1.5"/><path d="M15 8v14M8 15h14" stroke="#fff" stroke-width="4"/>`);
    case 'LOG':
      return wrap(`<rect x="4" y="6" width="22" height="18" rx="2" ${halo}/><rect x="4" y="6" width="22" height="18" rx="2" fill="#c8e6c9" stroke="${c}" stroke-width="2.5"/><path d="M8 18h14M8 13h14" stroke="${c}" stroke-width="2"/>`);
    case 'NU':
      return wrap(`<path d="M15 2v26M2 15h26" ${halo}/><path d="M15 2v26M2 15h26" stroke="${c}" stroke-width="3.5"/><circle cx="15" cy="15" r="6" fill="none" stroke="${c}" stroke-width="2.5"/>`);
    case 'ENY':
      return wrap(`<path d="M15 2 28 15 15 28 2 15z" ${halo}/><path d="M15 2 28 15 15 28 2 15z" fill="#ffb3b3" stroke="${c}" stroke-width="2.5"/>`);
    case 'KLI':
      return wrap(`<path d="M5 5l20 20M25 5 5 25" ${halo}/><path d="M5 5l20 20M25 5 5 25" stroke="${c}" stroke-width="4"/><circle cx="15" cy="15" r="4" fill="${c}"/>`);
    default:
      return wrap(`<circle cx="15" cy="15" r="8" ${halo}/><circle cx="15" cy="15" r="8" fill="${c}" stroke="#fff" stroke-width="2"/>`);
  }
}

export function lineStyle(kind) {
  const k = kindOf(kind);
  return { color: k.color, weight: 3, ...(k.style || {}) };
}

export function areaStyle(kind) {
  const k = kindOf(kind);
  return { color: k.color, fillColor: k.color, weight: 2, fillOpacity: 0.1, ...(k.style || {}) };
}

export function arrowHead(coords, kind) {
  if (coords.length < 2) return null;
  const a = { lat: coords[coords.length - 2][0], lon: coords[coords.length - 2][1] };
  const b = { lat: coords[coords.length - 1][0], lon: coords[coords.length - 1][1] };
  const deg = bearing(a, b);
  const c = kindOf(kind).color;
  const big = kind === 'ASIS';
  const sz = big ? 30 : 22;
  return L.marker([b.lat, b.lon], {
    interactive: false,
    keyboard: false,
    icon: L.divIcon({
      className: '',
      iconSize: [sz, sz],
      iconAnchor: [sz / 2, sz / 2],
      html: `<svg width="${sz}" height="${sz}" viewBox="0 0 20 20" style="transform:rotate(${deg}deg)"><path d="M10 1 18 18 10 13 2 18z" fill="${c}" stroke="#fff" stroke-width="1.2"/></svg>`
    })
  });
}

// Linijos ilgis metrais ir zonos plotas hektarais (pakanka kelių km atstumams)
export function lineLength(coords) {
  let m = 0;
  for (let i = 1; i < coords.length; i++) {
    const R = 6371008.8;
    const r = Math.PI / 180;
    const [la1, lo1] = coords[i - 1];
    const [la2, lo2] = coords[i];
    const h = Math.sin(((la2 - la1) * r) / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2;
    m += 2 * R * Math.asin(Math.sqrt(h));
  }
  return m;
}

export function areaHa(coords) {
  if (coords.length < 3) return 0;
  const lat0 = coords.reduce((a, c) => a + c[0], 0) / coords.length;
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180);
  const ky = 110540;
  let s = 0;
  for (let i = 0; i < coords.length; i++) {
    const [y1, x1] = coords[i];
    const [y2, x2] = coords[(i + 1) % coords.length];
    s += x1 * kx * (y2 * ky) - x2 * kx * (y1 * ky);
  }
  return Math.abs(s) / 2 / 10000;
}

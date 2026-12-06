// Operacijos blokas: BV pasirinkti 1 km MGRS kvadratai. Rodomas visiems, už jo ribų – patamsinta.
import L from 'leaflet';
import { toMGRS, parseCoord } from './geo.js';
import { toUTM, fromUTM } from './utm.js';

export const squareId = (lat, lon) => toMGRS(lat, lon, 2).replace(/\s+/g, '');

function sqUTM(id) {
  const m = id.match(/^(\d{1,2})([C-X])([A-Z]{2})(\d{2})(\d{2})$/);
  if (!m) return null;
  const zone = +m[1];
  const p = parseCoord(`${m[1]}${m[2]}${m[3]}${m[4]}000${m[5]}000`);
  if (!p) return null;
  const u = toUTM(p.lat, p.lon, zone);
  return { zone, e: Math.round(u.e / 1000) * 1000, n: Math.round(u.n / 1000) * 1000 };
}

export function squareCorners(id) {
  const u = sqUTM(id);
  if (!u) return null;
  return [
    [0, 0],
    [0, 1000],
    [1000, 1000],
    [1000, 0]
  ].map(([de, dn]) => {
    const ll = fromUTM(u.zone, u.e + de, u.n + dn);
    return [ll.lat, ll.lon];
  });
}

export function blockBounds(ids) {
  const pts = ids.flatMap((id) => squareCorners(id) || []);
  if (!pts.length) return null;
  return L.latLngBounds(pts);
}

// Užpildo stačiakampį tarp kraštinių pasirinktų kvadratų
export function fillRect(ids) {
  const us = ids.map(sqUTM).filter(Boolean);
  if (!us.length) return ids;
  const zone = us[0].zone;
  const same = us.filter((u) => u.zone === zone);
  const e0 = Math.min(...same.map((u) => u.e));
  const e1 = Math.max(...same.map((u) => u.e));
  const n0 = Math.min(...same.map((u) => u.n));
  const n1 = Math.max(...same.map((u) => u.n));
  if ((e1 - e0) / 1000 * ((n1 - n0) / 1000) > 900) return ids;
  const out = new Set(ids);
  for (let e = e0; e <= e1; e += 1000)
    for (let n = n0; n <= n1; n += 1000) {
      const c = fromUTM(zone, e + 500, n + 500);
      out.add(squareId(c.lat, c.lon));
    }
  return [...out];
}

// Patamsinimas už bloko ir išorinis kontūras
export function drawBlock(group, ids, { editing = false } = {}) {
  group.clearLayers();
  if (!ids?.length) return;
  const polys = ids.map(squareCorners).filter(Boolean);
  if (!editing) {
    const world = [
      [-85, -180],
      [-85, 180],
      [85, 180],
      [85, -180]
    ];
    L.polygon([world, ...polys], { stroke: false, fillColor: '#000', fillOpacity: 0.35, interactive: false }).addTo(group);
  } else {
    polys.forEach((p) => L.polygon(p, { color: '#ffb300', weight: 1, fillColor: '#ffb300', fillOpacity: 0.3, interactive: false }).addTo(group));
  }
  // kontūras: tik kraštinės, kurių kaimyno nėra bloke
  const set = new Set(ids);
  ids.forEach((id) => {
    const u = sqUTM(id);
    if (!u) return;
    const nb = (de, dn) => {
      const c = fromUTM(u.zone, u.e + 500 + de, u.n + 500 + dn);
      return set.has(squareId(c.lat, c.lon));
    };
    const c = squareCorners(id);
    const sides = [
      [!nb(-1000, 0), [c[0], c[1]]],
      [!nb(0, 1000), [c[1], c[2]]],
      [!nb(1000, 0), [c[2], c[3]]],
      [!nb(0, -1000), [c[3], c[0]]]
    ];
    sides.forEach(([draw, seg]) => draw && L.polyline(seg, { color: '#ffb300', weight: 3, interactive: false }).addTo(group));
  });
}

// MGRS / UTM tinklelis žemėlapyje: 1 km (arti), 10 km, 100 km linijos su numeriais kaip topografiniame žemėlapyje
import L from 'leaflet';
import { forward } from 'mgrs/dist/mgrs.esm.js';
import { toUTM, fromUTM, zoneOf, cmOf } from './utm.js';
import { toMGRS } from './geo.js';
import { fmtUTM } from './utm.js';

export const COORD_FMTS = { mgrs: 'MGRS', utm: 'UTM', ll: 'Laipsniai' };
export function fmtCoord(lat, lon, fmt = 'mgrs') {
  if (fmt === 'utm') return fmtUTM(lat, lon);
  if (fmt === 'll') return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  return toMGRS(lat, lon);
}

const label = (latlng, text, cls) => L.marker(latlng, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'grid-wrap', html: `<span class="grid-lbl ${cls}">${text}</span>`, iconSize: [0, 0] }) });

export function drawGrid(group, map) {
  group.clearLayers();
  const z = map.getZoom();
  const step = z >= 12 ? 1000 : z >= 9 ? 10000 : z >= 6 ? 100000 : 0;
  if (!step) return;
  const b = map.getBounds();
  const c = map.getCenter();
  const zone = zoneOf(c.lng);
  const wLon = cmOf(zone) - 3;
  const eLon = cmOf(zone) + 3;
  const clampLon = (x) => Math.min(Math.max(x, wLon), eLon);
  const corners = [b.getSouthWest(), b.getNorthWest(), b.getNorthEast(), b.getSouthEast()].map((p) => toUTM(p.lat, clampLon(p.lng), zone));
  const E0 = Math.floor(Math.min(...corners.map((p) => p.e)) / step) * step;
  const E1 = Math.ceil(Math.max(...corners.map((p) => p.e)) / step) * step;
  const N0 = Math.floor(Math.min(...corners.map((p) => p.n)) / step) * step;
  const N1 = Math.ceil(Math.max(...corners.map((p) => p.n)) / step) * step;
  if ((E1 - E0) / step > 80 || (N1 - N0) / step > 80) return;
  const samples = 16;
  const inZone = (ll) => ll.lon >= wLon - 1e-9 && ll.lon <= eLon + 1e-9;
  const style = (v) => ({ color: '#1565ff', weight: v % 100000 === 0 ? 2 : v % 10000 === 0 && step < 10000 ? 1.4 : 0.8, opacity: 0.75, interactive: false });
  const kmTxt = (v) => (step === 1000 ? String(Math.floor((v % 100000) / 1000)).padStart(2, '0') : step === 10000 ? String(Math.floor((v % 100000) / 10000)) : '');

  // apatinis ir kairysis kraštai etiketėms
  const sz = map.getSize();
  const bottom = map.containerPointToLatLng([sz.x / 2, sz.y - 14]);
  const left = map.containerPointToLatLng([14, sz.y / 2]);

  for (let e = E0; e <= E1; e += step) {
    const pts = [];
    for (let i = 0; i <= samples; i++) {
      const ll = fromUTM(zone, e, N0 + ((N1 - N0) * i) / samples);
      if (inZone(ll)) pts.push([ll.lat, ll.lon]);
    }
    if (pts.length > 1) L.polyline(pts, style(e)).addTo(group);
    const t = kmTxt(e);
    if (t) {
      const nb = toUTM(bottom.lat, clampLon(bottom.lng), zone).n;
      const ll = fromUTM(zone, e, nb);
      if (inZone(ll) && b.contains([ll.lat, ll.lon])) label([ll.lat, ll.lon], t, 'x').addTo(group);
    }
  }
  for (let n = N0; n <= N1; n += step) {
    const pts = [];
    for (let i = 0; i <= samples; i++) {
      const ll = fromUTM(zone, E0 + ((E1 - E0) * i) / samples, n);
      if (inZone(ll)) pts.push([ll.lat, ll.lon]);
    }
    if (pts.length > 1) L.polyline(pts, style(n)).addTo(group);
    const t = kmTxt(n);
    if (t) {
      const el = toUTM(left.lat, clampLon(left.lng), zone).e;
      const ll = fromUTM(zone, el, n);
      if (inZone(ll) && b.contains([ll.lat, ll.lon])) label([ll.lat, ll.lon], t, 'y').addTo(group);
    }
  }
  // 100 km kvadratų pavadinimai (LA, LB…)
  if (step <= 10000) {
    for (let e = Math.floor(E0 / 100000) * 100000; e <= E1; e += 100000)
      for (let n = Math.floor(N0 / 100000) * 100000; n <= N1; n += 100000) {
        const ll = fromUTM(zone, e + 50000, n + 50000);
        const tl = fromUTM(zone, Math.max(e, E0) + step * 0.3, Math.min(n + 100000, N1) - step * 0.6);
        if (!inZone(tl) || !b.contains([tl.lat, tl.lon])) continue;
        try {
          const sq = String(forward([ll.lon, ll.lat], 0)).replace(/^\d+[C-X]/, '');
          label([tl.lat, tl.lon], `${zone}${String(forward([ll.lon, ll.lat], 0)).match(/^\d+([C-X])/)?.[1] || ''} ${sq}`, 'sq').addTo(group);
        } catch {}
      }
  }
}

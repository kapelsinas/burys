// Ženklo ar savo žemėlapio perkėlimas, dydžio keitimas ir pasukimas.
// Skaičiuojama pikselių erdvėje fiksuotu priartinimu (z0): perkelti (dx, dy), mastelis (sc) ir pasukimas (ang°) apie centrą.
import L from 'leaflet';

const rad = (d) => (d * Math.PI) / 180;
const rot = (v, a) => L.point(v.x * Math.cos(rad(a)) - v.y * Math.sin(rad(a)), v.x * Math.sin(rad(a)) + v.y * Math.cos(rad(a)));

export const IDENT = { dx: 0, dy: 0, ang: 0, sc: 1 };

// Ženklui: centras – taškų vidurys; rankenėlė – viršutinis dešinys apribojančio stačiakampio kampas
export function featureBase(map, coords) {
  const z0 = map.getZoom();
  const P = coords.map((c) => map.project(L.latLng(c[0], c[1]), z0));
  const c0 = P.reduce((a, p) => a.add(p), L.point(0, 0)).divideBy(P.length);
  const maxX = Math.max(...P.map((p) => p.x));
  const minY = Math.min(...P.map((p) => p.y));
  let v0 = L.point(maxX - c0.x, minY - c0.y);
  if (v0.distanceTo(L.point(0, 0)) < 60) v0 = L.point(50, -50);
  return { z0, P, c0, v0 };
}

// Savam žemėlapiui: stačiakampis + jau esamas pasukimas
export function overlayBase(map, bounds, rot0 = 0) {
  const z0 = map.getZoom();
  const b = L.latLngBounds(bounds);
  const a = map.project(b.getNorthWest(), z0);
  const c = map.project(b.getSouthEast(), z0);
  const c0 = a.add(c).divideBy(2);
  const half = L.point(Math.abs(c.x - a.x) / 2, Math.abs(c.y - a.y) / 2);
  return { z0, c0, half, rot0, v0: rot(L.point(half.x, -half.y), rot0) };
}

export const centerOf = (base, p) => base.c0.add(L.point(p.dx, p.dy));

export function featureCoords(map, base, p) {
  const c = centerOf(base, p);
  return base.P.map((q) => {
    const v = rot(q.subtract(base.c0).multiplyBy(p.sc), p.ang);
    const ll = map.unproject(c.add(v), base.z0);
    return [+ll.lat.toFixed(6), +ll.lng.toFixed(6)];
  });
}

export function overlayGeom(map, base, p) {
  const c = centerOf(base, p);
  const h = base.half.multiplyBy(p.sc);
  const nw = map.unproject(c.subtract(h), base.z0);
  const se = map.unproject(c.add(h), base.z0);
  return {
    bounds: [
      [+nw.lat.toFixed(6), +nw.lng.toFixed(6)],
      [+se.lat.toFixed(6), +se.lng.toFixed(6)]
    ],
    rot: Math.round((((base.rot0 + p.ang) % 360) + 540) % 360 - 180) // −180…180
  };
}

export const handleLL = (map, base, p) => map.unproject(centerOf(base, p).add(rot(base.v0.multiplyBy(p.sc), p.ang)), base.z0);
export const centerLL = (map, base, p) => map.unproject(centerOf(base, p), base.z0);

// Rankenėlės tempimas: grąžina naujus parametrus
export function dragRotate(map, base, startP, startPx, nowLL) {
  const c = centerOf(base, startP);
  const v1 = startPx.subtract(c);
  const v2 = map.project(nowLL, base.z0).subtract(c);
  const l1 = Math.hypot(v1.x, v1.y) || 1;
  const l2 = Math.hypot(v2.x, v2.y);
  let ang = startP.ang + ((Math.atan2(v2.y, v2.x) - Math.atan2(v1.y, v1.x)) * 180) / Math.PI;
  ang = ((ang + 540) % 360) - 180;
  // prilimpa prie 0° ir kas 90°, kad lengva būtų ištiesinti
  const r0 = base.rot0 || 0;
  const snap = Math.round((ang + r0) / 90) * 90;
  if (Math.abs(ang + r0 - snap) < 2.5) ang = snap - r0;
  return { ...startP, ang, sc: Math.min(20, Math.max(0.05, startP.sc * (l2 / l1))) };
}

export const handleIcon = (cls, svg) => L.divIcon({ className: '', html: `<div class="tf-handle ${cls}">${svg}</div>`, iconSize: [40, 40], iconAnchor: [20, 20] });

// Savo žemėlapio rėmelio kampai (su pasukimu) – punktyrinis kontūras
export function overlayCorners(map, base, p) {
  const c = centerOf(base, p);
  const h = base.half.multiplyBy(p.sc);
  const a = base.rot0 + p.ang;
  return [L.point(-h.x, -h.y), L.point(h.x, -h.y), L.point(h.x, h.y), L.point(-h.x, h.y)].map((v) => map.unproject(c.add(rot(v, a)), base.z0));
}

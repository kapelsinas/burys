// Bendras žemėlapio piešimas: pagrindinis žemėlapis ir koordinačių parinkiklis naudoja tą patį.
import { useEffect, useState } from 'preact/hooks';
import L from 'leaflet';
import { KINDS, LAYERS, kindOf, normKind, pointSvg, lineStyle, areaStyle, arrowHead } from './symbols.js';
import { getAsset } from './assets.js';

export const BASES = {
  topo: { label: 'Topo', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', opts: { maxZoom: 17, subdomains: 'abc', attribution: '© OpenStreetMap, SRTM | © OpenTopoMap (CC-BY-SA)' } },
  sat: { label: 'Palydovas', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', opts: { maxZoom: 19, attribution: 'Tiles © Esri — Esri, Maxar, Earthstar Geographics' } },
  osm: { label: 'OSM', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', opts: { maxZoom: 19, attribution: '© OpenStreetMap contributors' } },
  none: { label: 'Be pagrindo' }
};

export function savedBase() {
  try {
    return localStorage.getItem('burys:base') || 'topo';
  } catch {
    return 'topo';
  }
}

export function setBaseLayer(map, prev, base) {
  if (prev) map.removeLayer(prev);
  const b = BASES[base];
  if (!b?.url) return null;
  const layer = L.tileLayer(b.url, { ...b.opts, crossOrigin: true }).addTo(map);
  layer.bringToBack();
  return layer;
}

export const normalizeFeature = (f) => {
  const kind = normKind(f);
  return { ...f, kind, type: KINDS[kind].geom, layer: f.layer && LAYERS[f.layer] ? f.layer : KINDS[kind].layer };
};

export const featureCenter = (f) => {
  if (f.type === 'point') return { lat: f.coords[0][0], lon: f.coords[0][1] };
  const n = f.coords.length;
  return { lat: f.coords.reduce((a, c) => a + c[0], 0) / n, lon: f.coords.reduce((a, c) => a + c[1], 0) / n };
};

export function drawFeatures(group, features, onClick) {
  group.clearLayers();
  const order = { area: 0, line: 1, point: 2 };
  for (const f of [...features].sort((a, b) => order[a.type] - order[b.type])) {
    let layer;
    if (f.type === 'point') {
      layer = L.marker(f.coords[0], { icon: L.divIcon({ className: '', html: pointSvg(f.kind, 30), iconSize: [30, 30], iconAnchor: [15, 15] }) });
      layer.bindTooltip(f.name, { permanent: true, direction: 'right', className: 'feat-label', offset: [12, 0] });
    } else if (f.type === 'line') {
      layer = L.featureGroup([L.polyline(f.coords, { color: '#fff', weight: lineStyle(f.kind).weight + 3, opacity: 0.55 }), L.polyline(f.coords, lineStyle(f.kind))]);
      const mid = f.coords[Math.floor((f.coords.length - 1) / 2)];
      const nxt = f.coords[Math.min(f.coords.length - 1, Math.floor((f.coords.length - 1) / 2) + 1)];
      L.tooltip({ permanent: true, direction: 'center', className: 'feat-label' }).setLatLng([(mid[0] + nxt[0]) / 2, (mid[1] + nxt[1]) / 2]).setContent(f.name).addTo(layer);
      if (kindOf(f.kind).arrow) arrowHead(f.coords, f.kind)?.addTo(layer);
    } else {
      layer = L.polygon(f.coords, areaStyle(f.kind));
      layer.bindTooltip(f.name, { permanent: true, direction: 'center', className: 'feat-label' });
    }
    if (onClick) layer.on('click', (e) => onClick(f, e));
    layer.addTo(group);
  }
}

// Įkelia savus žemėlapius; grąžina valymo funkciją
export function drawOverlays(group, overlays, prefs) {
  let alive = true;
  const urls = [];
  (async () => {
    const layers = [];
    for (const o of overlays) {
      const p = { on: true, op: 0.85, ...(prefs[o.id] || {}) };
      if (!p.on) continue;
      const blob = await getAsset(o.id);
      if (!blob) continue;
      const url = URL.createObjectURL(blob);
      urls.push(url);
      layers.push(L.imageOverlay(url, o.bounds, { opacity: p.op, interactive: false }));
    }
    if (!alive) return;
    group.clearLayers();
    layers.forEach((l) => l.addTo(group));
  })();
  return () => {
    alive = false;
    setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 1000);
  };
}

export const meIcon = () => L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });

export function useGeo(active) {
  const [pos, setPos] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!active) {
      setPos(null);
      return;
    }
    if (!navigator.geolocation) return setErr('GPS nepasiekiamas');
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setErr('');
        setPos({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy });
      },
      (e) => setErr(e.code === 1 ? 'GPS leidimas nesuteiktas' : 'GPS signalo nėra'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [active]);
  return { pos, err };
}

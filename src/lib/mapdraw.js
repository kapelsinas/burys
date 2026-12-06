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

// Plytelių sluoksnis, kuris pirma žiūri į parsisiųsto bloko talpyklą (veikia ir be interneto)
const CachedTileLayer = L.TileLayer.extend({
  createTile(coords, done) {
    const tile = document.createElement('img');
    L.DomEvent.on(tile, 'load', L.Util.bind(this._tileOnLoad, this, done, tile));
    L.DomEvent.on(tile, 'error', L.Util.bind(this._tileOnError, this, done, tile));
    tile.crossOrigin = '';
    tile.alt = '';
    tile.setAttribute('role', 'presentation');
    const url = this.getTileUrl(coords);
    import('./offline.js')
      .then((m) => m.cachedTile(url))
      .then((b) => {
        if (b) {
          const u = URL.createObjectURL(b);
          tile.addEventListener('load', () => setTimeout(() => URL.revokeObjectURL(u), 1000), { once: true });
          tile.src = u;
        } else tile.src = url;
      });
    return tile;
  }
});

export function setBaseLayer(map, prev, base) {
  if (prev) map.removeLayer(prev);
  const b = BASES[base];
  if (!b?.url) return null;
  const layer = new CachedTileLayer(b.url, { ...b.opts, crossOrigin: true }).addTo(map);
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

const lblCls = (f) => 'feat-label prio-' + (f.type === 'point' ? 0 : f.type === 'line' ? 1 : 2) + (f.src === 'me' ? ' mine' : f.src?.startsWith('sq:') ? ' squad' : '');

// Persidengiančios etiketės slepiamos: pirma taškai, tada linijos, tada zonos
export function declutter(container) {
  const els = [...container.querySelectorAll('.leaflet-tooltip.feat-label')];
  const pr = (el) => (el.classList.contains('prio-0') ? 0 : el.classList.contains('prio-1') ? 1 : 2);
  els.sort((a, b) => pr(a) - pr(b));
  const placed = [];
  for (const el of els) {
    el.style.visibility = '';
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const hit = placed.some((p) => r.left < p.right + 2 && r.right > p.left - 2 && r.top < p.bottom + 1 && r.bottom > p.top - 1);
    if (hit) el.style.visibility = 'hidden';
    else placed.push(r);
  }
}

export function drawFeatures(group, features, onClick) {
  group.clearLayers();
  const order = { area: 0, line: 1, point: 2 };
  for (const f of [...features].sort((a, b) => order[a.type] - order[b.type])) {
    let layer;
    if (f.type === 'point') {
      layer = L.marker(f.coords[0], { icon: L.divIcon({ className: '', html: pointSvg(f.kind, 30), iconSize: [30, 30], iconAnchor: [15, 15] }) });
      if (f.name) layer.bindTooltip(f.name, { permanent: true, direction: 'right', className: lblCls(f), offset: [12, 0] });
    } else if (f.type === 'line') {
      layer = L.featureGroup([L.polyline(f.coords, { color: '#fff', weight: lineStyle(f.kind).weight + 3, opacity: 0.55 }), L.polyline(f.coords, lineStyle(f.kind))]);
      const mid = f.coords[Math.floor((f.coords.length - 1) / 2)];
      const nxt = f.coords[Math.min(f.coords.length - 1, Math.floor((f.coords.length - 1) / 2) + 1)];
      if (f.name) L.tooltip({ permanent: true, direction: 'center', className: lblCls(f) }).setLatLng([(mid[0] + nxt[0]) / 2, (mid[1] + nxt[1]) / 2]).setContent(f.name).addTo(layer);
      if (kindOf(f.kind).arrow) arrowHead(f.coords, f.kind)?.addTo(layer);
    } else {
      layer = L.polygon(f.coords, areaStyle(f.kind));
      if (f.name) layer.bindTooltip(f.name, { permanent: true, direction: 'center', className: lblCls(f) });
    }
    if (onClick) layer.on('click', (e) => onClick(f, e));
    layer.addTo(group);
  }
}

// Paveikslėlis, kurį galima pasukti apie jo centrą (savi žemėlapiai)
export const RotImage = L.ImageOverlay.extend({
  setAngle(a) {
    this.options.angle = a;
    this._rot();
    return this;
  },
  _reset() {
    L.ImageOverlay.prototype._reset.call(this);
    this._rot();
  },
  _animateZoom(e) {
    L.ImageOverlay.prototype._animateZoom.call(this, e);
    this._rot();
  },
  _rot() {
    const img = this._image;
    if (!img) return;
    const t = (img.style.transform || '').replace(/ translate\([^)]*\) rotate\([^)]*\) translate\([^)]*\)$/, '');
    const a = this.options.angle || 0;
    const w = parseFloat(img.style.width) / 2 || 0;
    const h = parseFloat(img.style.height) / 2 || 0;
    img.style.transform = a ? `${t} translate(${w}px, ${h}px) rotate(${a}deg) translate(${-w}px, ${-h}px)` : t;
  }
});

// Įkelia savus žemėlapius; grąžina valymo funkciją
export function drawOverlays(group, overlays, prefs, onClick) {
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
      const l = new RotImage(url, o.bounds, { opacity: p.op, interactive: !!onClick, angle: o.rot || 0 });
      if (onClick) l.on('click', (e) => onClick(o, e));
      layers.push(l);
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

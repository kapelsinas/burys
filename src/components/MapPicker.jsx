// Vietos parinkimas žemėlapyje: kryžiukas centre, bakstelėjimas – perkelia, ženklas – prisiriša prie jo.
// Naudojama raportuose (SALUTE, MEDEVAC, ugnies iškvietimas), patruliuose ir kitur.
import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import L from 'leaflet';
import { useStore } from '../lib/store.js';
import { Field, Icon, toast } from './ui.jsx';
import { toMGRS, parseCoord, distance, gridBearing, mils4, fmtDist, bboxOf } from '../lib/geo.js';
import { overlaysOf } from '../lib/assets.js';
import { savedBase, setBaseLayer, normalizeFeature, drawFeatures, drawOverlays, meIcon, useGeo } from '../lib/mapdraw.js';
import { pointSvg } from '../lib/symbols.js';
import { drawGrid } from '../lib/mapgrid.js';
import { allMarks, srcGroup } from '../lib/marks.js';
import { drawBlock } from '../lib/block.js';
import { drawPacks } from './Packs.jsx';

// Vietovės kontekstas trumpoms koordinatėms (809 305): ženklų vidurys
export function coordCtx(pkg) {
  const pts = (pkg?.sections?.map?.data?.features || []).flatMap((f) => f.coords);
  if (!pts.length) return null;
  return { lat: pts.reduce((a, c) => a + c[0], 0) / pts.length, lon: pts.reduce((a, c) => a + c[1], 0) / pts.length };
}

export function parseIn(pkg, text) {
  return parseCoord(String(text || '').replace(/\(.*\)$/, '').trim(), coordCtx(pkg));
}

export function gpsOnce() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('GPS nepasiekiamas'));
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }), () => rej(new Error('Nepavyko gauti GPS')), {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 30000
    });
  });
}

export function MapPicker({ title = 'Pasirink vietą', initial, from, fromLabel = 'stebėtojo', digits = 5, onPick, onClose }) {
  const s = useStore();
  const pkg = s.pkg;
  const off = s.settings.mapLayersOff || [];
  const features = allMarks(s).filter((f) => !off.includes(f.layer) && !(s.settings.mapSrcOff || []).includes(srcGroup(f.src)));
  const packPts = (s.local.packs || []).filter((x) => x.on !== false).flatMap((x) => x.points);
  const points = [...features.filter((f) => f.type === 'point'), ...packPts.map((p) => ({ name: p.name, kind: 'pack', coords: [[p.lat, p.lon]] }))];
  const overlays = overlaysOf(pkg);
  const prefs = s.settings.overlays || {};
  const el = useRef();
  const mapRef = useRef();
  const lineRef = useRef();
  const meRef = useRef();
  const snapRef = useRef(null);
  const [c, setC] = useState(null);
  const [snap, setSnap] = useState(null);
  const [gps, setGps] = useState(false);
  const { pos, err } = useGeo(gps);

  const go = (lat, lon, name = null, zoom) => {
    const map = mapRef.current;
    snapRef.current = name;
    map.setView([lat, lon], zoom || Math.max(map.getZoom(), 15));
    setSnap(name);
  };

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const map = L.map(el.current, { zoomControl: false, attributionControl: false });
    mapRef.current = map;
    const p0 = initial && (typeof initial === 'string' ? parseIn(pkg, initial) : initial);
    if (p0) map.setView([p0.lat, p0.lon], 15);
    else {
      const bb = bboxOf([...features.flatMap((f) => f.coords), ...(from ? [[from.lat, from.lon]] : [])].map((x) => ({ lat: x[0], lon: x[1] })));
      if (bb) map.fitBounds(bb, { padding: [40, 40], maxZoom: 15 });
      else map.setView([54.9, 23.9], 7);
    }
    setBaseLayer(map, null, savedBase());
    const ov = L.layerGroup().addTo(map);
    drawBlock(L.layerGroup().addTo(map), pkg.sections.map.data.block?.squares || []);
    const gg = L.layerGroup().addTo(map);
    const fg = L.layerGroup().addTo(map);
    drawPacks(L.layerGroup().addTo(map), s.local.packs || []);
    const cleanup = drawOverlays(ov, overlays, prefs);
    drawFeatures(fg, features, (f, e) => {
      L.DomEvent.stopPropagation(e);
      if (f.type === 'point') go(f.coords[0][0], f.coords[0][1], f.name);
      else map.panTo(e.latlng);
    });
    if (from) {
      L.marker([from.lat, from.lon], { interactive: false, icon: L.divIcon({ className: '', html: '<div class="obs-dot"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }) }).addTo(map);
      lineRef.current = L.polyline([[from.lat, from.lon], [from.lat, from.lon]], { color: '#ff1744', weight: 2, dashArray: '6 6', interactive: false }).addTo(map);
    }
    const upd = () => {
      const cc = map.getCenter();
      setC({ lat: cc.lat, lon: cc.lng });
      lineRef.current?.setLatLngs([[from.lat, from.lon], cc]);
    };
    map.on('move', () => lineRef.current && from && lineRef.current.setLatLngs([[from.lat, from.lon], map.getCenter()]));
    map.on('moveend', () => {
      if (s.settings.mapGrid !== false) drawGrid(gg, map);
      upd();
      setSnap(snapRef.current);
      snapRef.current = null;
    });
    map.on('click', (e) => map.panTo(e.latlng));
    upd();
    if (s.settings.mapGrid !== false) drawGrid(gg, map);
    // apatinis skydelis keičia aukštį – žemėlapis turi žinoti tikrą dydį, kad centras sutaptų su kryžiuku
    const ro = new ResizeObserver(() => map.invalidateSize({ pan: true, animate: false }));
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      document.body.style.overflow = '';
      cleanup();
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!pos) return;
    if (!meRef.current) {
      meRef.current = L.marker([pos.lat, pos.lon], { interactive: false, icon: meIcon() }).addTo(map);
      go(pos.lat, pos.lon, null);
    } else meRef.current.setLatLng([pos.lat, pos.lon]);
  }, [pos]);

  useEffect(() => {
    if (err) toast(err);
  }, [err]);

  const mgrs = c ? toMGRS(c.lat, c.lon, digits) : '';
  const rel = (a, label) =>
    a && c ? (
      <small class="mono">
        Nuo {label}: {fmtDist(distance(a, c))} · {mils4(gridBearing(a, c))} tūkst.
      </small>
    ) : null;

  return createPortal(
    <div class="picker" role="dialog" aria-label={title}>
      <div class="picker-top">
        <button class="icon-btn" aria-label="Uždaryti" onClick={onClose}>
          <Icon name="x" />
        </button>
        <b class="grow">{title}</b>
        <button class={`icon-btn ${gps ? 'on' : ''}`} aria-label="Mano GPS" onClick={() => (gps && pos ? go(pos.lat, pos.lon) : setGps(true))}>
          <Icon name="gps" />
        </button>
      </div>
      <div class="picker-map">
        <div ref={el} style="position:absolute;inset:0" />
        <svg class="crosshair" viewBox="0 0 34 34" style={{ color: '#ff1744' }}>
          <path d="M17 2v10M17 22v10M2 17h10M22 17h10" stroke="currentColor" stroke-width="2.5" />
          <circle cx="17" cy="17" r="2" fill="currentColor" />
        </svg>
      </div>
      <div class="picker-bottom">
        {points.length > 0 && (
          <div class="chips-row">
            {points.map((f) => (
              <button class={`chip ${snap === f.name ? 'accent' : ''}`} onClick={() => go(f.coords[0][0], f.coords[0][1], f.name)}>
                {f.kind === 'pack' ? <span class="pack-pin" style="width:10px;height:10px" /> : <span dangerouslySetInnerHTML={{ __html: pointSvg(f.kind, 16) }} class="sym" />}
                {f.name}
              </button>
            ))}
          </div>
        )}
        <div class="row between">
          <div class="grow">
            <div class="mono" style="font-size:20px;font-weight:800">{mgrs}</div>
            <small style="display:block;min-height:1.4em">{snap ? `Ženklas: ${snap}` : ''}</small>
          </div>
        </div>
        {rel(from, fromLabel)}
        {pos && rel(pos, 'manęs')}
        <div class="btn-row" style="margin-top:8px">
          <button onClick={onClose}>Atšaukti</button>
          <button class="btn-primary" onClick={() => c && onPick({ lat: c.lat, lon: c.lon, mgrs, name: snap })}>
            <Icon name="check" /> Pasirinkti
          </button>
        </div>
        <small>Bakstelk žemėlapyje arba ženklą – kryžiukas persikels. Ženklų sąrašas – viršuje.</small>
      </div>
    </div>,
    document.body
  );
}

// Koordinačių laukas su „Mano GPS“ ir „Žemėlapyje“
export function CoordField({ label, value, onInput, hint, digits = 5, pickTitle, from, fromLabel, onPicked, withName = true }) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div class="stack tight">
      <Field label={label} value={value} onInput={onInput} mono hint={hint} />
      <div class="btn-row">
        <button
          class="btn-sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const p = await gpsOnce();
              onInput(toMGRS(p.lat, p.lon, digits));
              onPicked?.({ ...p, mgrs: toMGRS(p.lat, p.lon, digits), name: null, gps: true });
            } catch (e) {
              toast(e.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Icon name="gps" size={16} /> {busy ? 'Ieškoma…' : 'Mano GPS'}
        </button>
        <button class="btn-sm" onClick={() => setOpen(true)}>
          <Icon name="map" size={16} /> Žemėlapyje
        </button>
      </div>
      {open && (
        <MapPicker
          title={pickTitle || label}
          initial={parseIn(s.pkg, value) || undefined}
          digits={digits}
          from={from}
          fromLabel={fromLabel}
          onClose={() => setOpen(false)}
          onPick={(p) => {
            onInput(p.name && withName ? `${p.mgrs} (${p.name})` : p.mgrs);
            onPicked?.(p);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

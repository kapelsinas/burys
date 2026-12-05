import { useEffect, useRef, useState } from 'preact/hooks';
import L from 'leaflet';
import { useStore, getState } from '../lib/store.js';
import { Sheet, Field, Select, Icon, Seg, toast } from '../components/ui.jsx';
import { can, editSection } from '../lib/hooks.js';
import { FEATURE_KINDS } from '../lib/templates.js';
import { toMGRS, parseCoord, distance, bearing, toMils, fmtDist, bboxOf } from '../lib/geo.js';
import { randomId } from '../lib/crypto.js';
import { importCoordinateFile, pointsToFeatures, exportCoordinateZip, exportGPX } from '../lib/coordio.js';
import { shareFile, copyText } from '../lib/sync.js';

const LAYERS = {
  topo: { label: 'Topo', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', opts: { maxZoom: 17, subdomains: 'abc', attribution: '© OpenStreetMap, SRTM | © OpenTopoMap (CC-BY-SA)' } },
  sat: { label: 'Palydovas', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', opts: { maxZoom: 19, attribution: 'Tiles © Esri — Esri, Maxar, Earthstar Geographics' } },
  osm: { label: 'OSM', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', opts: { maxZoom: 19, attribution: '© OpenStreetMap contributors' } }
};

const kindColor = (k) => FEATURE_KINDS[k]?.color || '#37474f';
const center = (f) => (f.type === 'point' ? { lat: f.coords[0][0], lon: f.coords[0][1] } : { lat: f.coords.reduce((a, c) => a + c[0], 0) / f.coords.length, lon: f.coords.reduce((a, c) => a + c[1], 0) / f.coords.length });

function useGeo(active) {
  const [pos, setPos] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!active) return;
    if (!navigator.geolocation) {
      setErr('GPS nepasiekiamas');
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setErr('');
        setPos({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, heading: p.coords.heading });
      },
      (e) => setErr(e.code === 1 ? 'GPS leidimas nesuteiktas' : 'GPS signalo nėra'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [active]);
  return { pos, err };
}

function Rel({ from, to }) {
  if (!from) return <small>Įjunk GPS, kad matytum atstumą ir azimutą.</small>;
  const d = distance(from, to);
  const b = bearing(from, to);
  return (
    <div class="grid2">
      <div>
        <div class="kicker">Atstumas</div>
        <div class="big">{fmtDist(d)}</div>
      </div>
      <div>
        <div class="kicker">Azimutas</div>
        <div class="big mono">{String(toMils(b)).padStart(4, '0')}</div>
        <small>tūkst. · {Math.round(b)}°</small>
      </div>
    </div>
  );
}

function FeatureSheet({ f, myPos, editable, onClose }) {
  const [edit, setEdit] = useState(false);
  const [d, setD] = useState({ ...f, coordText: f.coords.map((c) => toMGRS(c[0], c[1])).join('\n') });
  const c = center(f);
  const save = () => {
    const coords = d.coordText.split(/\n/).map((l) => parseCoord(l)).filter(Boolean).map((p) => [p.lat, p.lon]);
    if (!coords.length) return toast('Neteisingos koordinatės');
    editSection('map', (m) => {
      const i = m.features.findIndex((x) => x.id === f.id);
      m.features[i] = { ...m.features[i], name: d.name, kind: d.kind, note: d.note, coords, type: coords.length === 1 ? 'point' : f.type === 'line' ? 'line' : 'area' };
      return m;
    });
    onClose();
  };
  return (
    <Sheet title={f.name} onClose={onClose}>
      {!edit ? (
        <div class="stack">
          <div>
            <span class="chip" style={{ borderColor: kindColor(f.kind) }}>
              {FEATURE_KINDS[f.kind]?.label || f.kind}
            </span>
          </div>
          {f.coords.map((cc, i) => (
            <button class="btn-ghost" style="justify-content:flex-start" onClick={async () => (await copyText(toMGRS(cc[0], cc[1])), toast('Nukopijuota'))}>
              <span class="mono" style="font-size:18px">{f.coords.length > 1 ? `${i + 1}. ` : ''}{toMGRS(cc[0], cc[1])}</span>
              <Icon name="copy" size={16} />
            </button>
          ))}
          {f.note && <p class="pre">{f.note}</p>}
          <Rel from={myPos} to={c} />
          {editable && (
            <div class="btn-row">
              <button onClick={() => setEdit(true)}>
                <Icon name="edit" /> Redaguoti
              </button>
              <button
                class="btn-danger"
                onClick={() => {
                  if (!confirm(`Pašalinti „${f.name}“?`)) return;
                  editSection('map', (m) => ({ ...m, features: m.features.filter((x) => x.id !== f.id) }));
                  onClose();
                }}
              >
                <Icon name="trash" /> Pašalinti
              </button>
            </div>
          )}
        </div>
      ) : (
        <div class="stack">
          <Field label="Pavadinimas" value={d.name} onInput={(v) => setD({ ...d, name: v })} />
          <Select label="Tipas" value={d.kind} onChange={(v) => setD({ ...d, kind: v })} options={Object.entries(FEATURE_KINDS).map(([value, k]) => ({ value, label: k.label }))} />
          <Field label="Koordinatės (MGRS arba lat, lon – po vieną eilutėje)" multiline rows={Math.max(2, f.coords.length)} mono value={d.coordText} onInput={(v) => setD({ ...d, coordText: v })} />
          <Field label="Pastaba" multiline value={d.note} onInput={(v) => setD({ ...d, note: v })} />
          <button class="btn-primary" onClick={save}>
            Išsaugoti
          </button>
        </div>
      )}
    </Sheet>
  );
}

function AddSheet({ mapCenter, myPos, onClose }) {
  const [d, setD] = useState({ name: '', kind: 'KT', type: 'point', coordText: toMGRS(mapCenter.lat, mapCenter.lng), note: '' });
  const add = () => {
    const coords = d.coordText.split(/\n/).map((l) => parseCoord(l)).filter(Boolean).map((p) => [p.lat, p.lon]);
    if (!coords.length) return toast('Neteisingos koordinatės');
    if (!d.name.trim()) return toast('Įrašyk pavadinimą');
    const type = coords.length === 1 ? 'point' : d.type === 'line' ? 'line' : 'area';
    editSection('map', (m) => ({ ...m, features: [...m.features, { id: randomId(4), name: d.name.trim(), kind: d.kind, type, coords, note: d.note }] }));
    toast('Pridėta');
    onClose();
  };
  return (
    <Sheet title="Naujas taškas / zona" onClose={onClose}>
      <div class="stack">
        <Field label="Pavadinimas" value={d.name} onInput={(v) => setD({ ...d, name: v })} placeholder="OBJ A, CCP, SP1, AA0101…" />
        <Select label="Tipas" value={d.kind} onChange={(v) => setD({ ...d, kind: v })} options={Object.entries(FEATURE_KINDS).map(([value, k]) => ({ value, label: k.label }))} />
        <Seg value={d.type} onChange={(v) => setD({ ...d, type: v })} options={[{ value: 'point', label: 'Taškas' }, { value: 'area', label: 'Zona' }, { value: 'line', label: 'Linija' }]} />
        <Field label={d.type === 'point' ? 'Koordinatės' : 'Kampai (po vieną eilutėje, tvarka)'} multiline rows={d.type === 'point' ? 1 : 4} mono value={d.coordText} onInput={(v) => setD({ ...d, coordText: v })} hint="MGRS (35U LA 80916 30589) arba 54.4091, 25.1652" />
        <div class="btn-row">
          <button class="btn-sm" onClick={() => setD({ ...d, coordText: (d.type === 'point' ? '' : d.coordText + '\n') + toMGRS(mapCenter.lat, mapCenter.lng) })}>
            + Žemėlapio centras
          </button>
          <button class="btn-sm" disabled={!myPos} onClick={() => setD({ ...d, coordText: (d.type === 'point' ? '' : d.coordText + '\n') + toMGRS(myPos.lat, myPos.lon) })}>
            + Mano GPS
          </button>
        </div>
        <Field label="Pastaba" multiline rows={2} value={d.note} onInput={(v) => setD({ ...d, note: v })} />
        <button class="btn-primary" onClick={add}>
          Pridėti
        </button>
      </div>
    </Sheet>
  );
}

export function MapView() {
  const s = useStore();
  const features = s.pkg.sections.map.data.features || [];
  const editable = can('map', s);
  const el = useRef();
  const mapRef = useRef();
  const layerRef = useRef();
  const baseRef = useRef();
  const meRef = useRef();
  const [base, setBase] = useState(() => localStorage.getItem('burys:base') || 'topo');
  const [gps, setGps] = useState(false);
  const { pos, err } = useGeo(gps);
  const [sel, setSel] = useState(null);
  const [adding, setAdding] = useState(false);
  const [menu, setMenu] = useState(false);
  const [list, setList] = useState(false);
  const [ctr, setCtr] = useState({ lat: 54.9, lng: 23.9 });

  useEffect(() => {
    const map = L.map(el.current, { zoomControl: false, attributionControl: true, preferCanvas: true });
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    const pts = features.flatMap((f) => f.coords.map((c) => ({ lat: c[0], lon: c[1] })));
    const bb = bboxOf(pts);
    if (bb) map.fitBounds(bb, { padding: [40, 40], maxZoom: 15 });
    else map.setView([54.9, 23.9], 7);
    const upd = () => setCtr(map.getCenter());
    map.on('moveend', upd);
    upd();
    setTimeout(() => map.invalidateSize(), 50);
    return () => map.remove();
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (baseRef.current) map.removeLayer(baseRef.current);
    const b = LAYERS[base] || LAYERS.topo;
    baseRef.current = L.tileLayer(b.url, { ...b.opts, crossOrigin: true }).addTo(map);
    baseRef.current.bringToBack();
    try {
      localStorage.setItem('burys:base', base);
    } catch {}
  }, [base]);

  const hadFeatures = useRef(features.length > 0);
  useEffect(() => {
    const g = layerRef.current;
    g.clearLayers();
    if (!hadFeatures.current && features.length) {
      hadFeatures.current = true;
      const bb = bboxOf(features.flatMap((f) => f.coords.map((c) => ({ lat: c[0], lon: c[1] }))));
      bb && mapRef.current.fitBounds(bb, { padding: [40, 40], maxZoom: 15 });
    }
    for (const f of features) {
      const color = kindColor(f.kind);
      let layer;
      if (f.type === 'point') {
        layer = L.circleMarker(f.coords[0], { radius: 9, color: '#fff', weight: 2, fillColor: color, fillOpacity: 1 });
      } else if (f.type === 'line') {
        layer = L.polyline(f.coords, { color, weight: 3 });
      } else {
        layer = L.polygon(f.coords, { color, weight: f.kind === 'AO' ? 3 : 2, fillOpacity: f.kind === 'AO' ? 0.04 : 0.15, dashArray: f.kind === 'AO' ? null : '6 4' });
      }
      layer.bindTooltip(f.name, { permanent: true, direction: f.type === 'point' ? 'right' : 'center', className: 'feat-label', offset: f.type === 'point' ? [8, 0] : [0, 0] });
      layer.on('click', () => setSel(f));
      layer.addTo(g);
    }
  }, [features]);

  useEffect(() => {
    const map = mapRef.current;
    if (!pos) {
      if (meRef.current) {
        map.removeLayer(meRef.current);
        meRef.current = null;
      }
      return;
    }
    if (!meRef.current) {
      meRef.current = L.marker([pos.lat, pos.lon], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), interactive: false }).addTo(map);
      map.setView([pos.lat, pos.lon], Math.max(map.getZoom(), 15));
    } else meRef.current.setLatLng([pos.lat, pos.lon]);
  }, [pos]);

  const onImport = async (e) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    try {
      const pts = await importCoordinateFile(file);
      if (!pts.length) return toast('Taškų nerasta');
      const feats = pointsToFeatures(pts);
      editSection('map', (m) => ({ ...m, features: [...m.features, ...feats] }));
      toast(`Importuota: ${feats.length}`);
      setMenu(false);
      const bb = bboxOf(pts);
      bb && mapRef.current.fitBounds(bb, { padding: [40, 40], maxZoom: 15 });
    } catch (x) {
      toast('Nepavyko: ' + x.message);
    }
  };

  const name = getState().pkg.sections.meta.data.name;
  const ref = pos || { lat: ctr.lat, lon: ctr.lng };

  return (
    <div class="map-wrap">
      <div id="map" ref={el} />
      <svg class="crosshair" viewBox="0 0 34 34" style={{ color: s.settings.theme === 'day' ? '#000' : '#fff' }}>
        <path d="M17 2v10M17 22v10M2 17h10M22 17h10" stroke="currentColor" stroke-width="2" />
      </svg>
      <div class="map-info">
        {pos ? (
          <>
            <div class="mono" style="font-weight:800;font-size:15px">{toMGRS(pos.lat, pos.lon)}</div>
            <small>Mano vieta · ±{Math.round(pos.acc)} m</small>
          </>
        ) : (
          <>
            <div class="mono" style="font-weight:800;font-size:15px">{toMGRS(ctr.lat, ctr.lng)}</div>
            <small>{err || 'Kryžiukas – žemėlapio centras'}</small>
          </>
        )}
      </div>
      <div class="map-tools">
        <button class={gps ? 'btn-primary' : ''} aria-label="GPS" onClick={() => (gps && pos ? mapRef.current.setView([pos.lat, pos.lon], Math.max(mapRef.current.getZoom(), 15)) : setGps(!gps))}>
          <Icon name="gps" />
        </button>
        <button aria-label="Sluoksnis" onClick={() => setBase(base === 'topo' ? 'sat' : base === 'sat' ? 'osm' : 'topo')}>
          <Icon name="layers" />
        </button>
        <button aria-label="Sąrašas" onClick={() => setList(true)}>
          <Icon name="list" />
        </button>
        {editable && (
          <button aria-label="Pridėti" onClick={() => setAdding(true)}>
            <Icon name="plus" />
          </button>
        )}
        <button aria-label="Daugiau" onClick={() => setMenu(true)}>
          <Icon name="more" />
        </button>
      </div>
      {sel && <FeatureSheet f={sel} myPos={pos} editable={editable} onClose={() => setSel(null)} />}
      {adding && <AddSheet mapCenter={ctr} myPos={pos} onClose={() => setAdding(false)} />}
      {list && (
        <Sheet title={`Taškai (${features.length})`} onClose={() => setList(false)}>
          <small style="display:block;margin-bottom:8px">Atstumas ir azimutas nuo {pos ? 'tavo vietos' : 'žemėlapio centro'}.</small>
          <div class="list">
            {features.map((f) => {
              const c = center(f);
              return (
                <button
                  class="li"
                  onClick={() => {
                    setList(false);
                    mapRef.current.setView([c.lat, c.lon], Math.max(mapRef.current.getZoom(), 15));
                    setSel(f);
                  }}
                >
                  <span class="dot" style={{ background: kindColor(f.kind) }} />
                  <div class="grow">
                    <div style="font-weight:700">{f.name}</div>
                    <small class="mono">{toMGRS(c.lat, c.lon)}</small>
                  </div>
                  <div style="text-align:right">
                    <div class="mono">{fmtDist(distance(ref, c))}</div>
                    <small class="mono">{String(toMils(bearing(ref, c))).padStart(4, '0')}</small>
                  </div>
                </button>
              );
            })}
            {!features.length && (
              <div>
                <small>Taškų nėra.</small>
              </div>
            )}
          </div>
        </Sheet>
      )}
      {menu && (
        <Sheet title="Žemėlapis" onClose={() => setMenu(false)}>
          <div class="stack">
            <div>
              <div class="kicker" style="margin-bottom:6px">Sluoksnis</div>
              <Seg value={base} onChange={setBase} options={Object.entries(LAYERS).map(([value, l]) => ({ value, label: l.label }))} />
            </div>
            <div class="banner">
              <b>Offline žemėlapis:</b> kol turi internetą, pervažiuok per savo OR reikiamais priartinimais – peržiūrėtos plytelės išsaugomos telefone ir bus matomos be ryšio. Taškai, zonos, MGRS ir GPS veikia visada.
            </div>
            {editable && (
              <label class="btn btn-block">
                <Icon name="upload" /> Importuoti koordinates (zip, GPX, tekstas)
                <input type="file" class="hide" accept=".zip,.gpx,.xml,.txt,.csv" onChange={onImport} />
              </label>
            )}
            <button class="btn-block" onClick={() => shareFile(exportCoordinateZip(features, name), `CoordinatesExport-${name.replace(/\W+/g, '_')}.zip`, 'application/zip')}>
              <Icon name="download" /> Eksportuoti koordinačių programėlei (zip)
            </button>
            <button class="btn-block" onClick={() => shareFile(exportGPX(features, name), `${name.replace(/\W+/g, '_')}.gpx`, 'application/gpx+xml')}>
              <Icon name="download" /> Eksportuoti GPX
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

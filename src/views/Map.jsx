import { useEffect, useRef, useState } from 'preact/hooks';
import L from 'leaflet';
import { useStore, getState, setState } from '../lib/store.js';
import { Sheet, Field, Select, Seg, Icon, toast } from '../components/ui.jsx';
import { can, editSection } from '../lib/hooks.js';
import { toMGRS, parseCoord, distance, bearing, toMils, fmtDist, bboxOf } from '../lib/geo.js';
import { randomId } from '../lib/crypto.js';
import { KINDS, LAYERS, kindsOf, kindOf, normKind, pointSvg, lineStyle, areaStyle, arrowHead, lineLength, areaHa } from '../lib/symbols.js';
import { getAsset, putAsset, delAsset, prepareImage, overlaysOf, sealAsset, fetchMissingAssets, onAssetsChanged } from '../lib/assets.js';
import { shareFile, copyText } from '../lib/sync.js';

const BASES = {
  topo: { label: 'Topo', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', opts: { maxZoom: 17, subdomains: 'abc', attribution: '© OpenStreetMap, SRTM | © OpenTopoMap (CC-BY-SA)' } },
  sat: { label: 'Palydovas', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', opts: { maxZoom: 19, attribution: 'Tiles © Esri — Esri, Maxar, Earthstar Geographics' } },
  osm: { label: 'OSM', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', opts: { maxZoom: 19, attribution: '© OpenStreetMap contributors' } },
  none: { label: 'Be pagrindo' }
};

const GEOM_LABEL = { point: 'Taškas', line: 'Linija', area: 'Zona' };
const normalize = (f) => {
  const kind = normKind(f);
  return { ...f, kind, type: KINDS[kind].geom, layer: f.layer && LAYERS[f.layer] ? f.layer : KINDS[kind].layer };
};
const center = (f) => {
  if (f.type === 'point') return { lat: f.coords[0][0], lon: f.coords[0][1] };
  const n = f.coords.length;
  return { lat: f.coords.reduce((a, c) => a + c[0], 0) / n, lon: f.coords.reduce((a, c) => a + c[1], 0) / n };
};
const coordsToText = (coords) => coords.map((c) => toMGRS(c[0], c[1])).join('\n');

function useGeo(active) {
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

function Sym({ kind, size = 26 }) {
  const k = kindOf(kind);
  if (k.geom === 'point') return <span class="sym" dangerouslySetInnerHTML={{ __html: pointSvg(kind, size) }} />;
  const st = k.geom === 'line' ? lineStyle(kind) : areaStyle(kind);
  return (
    <svg class="sym" width={size} height={size} viewBox="0 0 30 30">
      {k.geom === 'line' ? (
        <>
          <path d="M3 22 C10 8, 20 26, 27 8" fill="none" stroke={st.color} stroke-width={Math.min(st.weight, 6)} stroke-dasharray={st.dashArray ? st.dashArray.split(' ').map((x) => x / 2).join(' ') : null} opacity={st.opacity || 1} stroke-linecap={st.lineCap || 'butt'} />
          {k.arrow && <path d="M27 8 l-7 1 4 5z" fill={st.color} />}
        </>
      ) : (
        <path d="M4 8 L22 4 L27 20 L10 26 Z" fill={st.color} fill-opacity={Math.max(st.fillOpacity, 0.15)} stroke={st.color} stroke-width={Math.min(st.weight, 3)} stroke-dasharray={st.dashArray ? st.dashArray.split(' ').map((x) => x / 2).join(' ') : null} />
      )}
    </svg>
  );
}

function Rel({ from, f }) {
  if (!from) return <small>Įjunk GPS – matysi atstumą ir azimutą iki šio taško.</small>;
  const to = f.type === 'point' ? center(f) : f.coords.map((c) => ({ lat: c[0], lon: c[1] })).sort((a, b) => distance(from, a) - distance(from, b))[0];
  const d = distance(from, to);
  const b = bearing(from, to);
  return (
    <div class="grid2">
      <div>
        <div class="kicker">Atstumas{f.type !== 'point' ? ' (art. taškas)' : ''}</div>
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

// ---------- pridėjimas / redagavimas ----------
function FeatureForm({ initial, ctx, onDraw, onClose }) {
  const [f, setF] = useState(initial);
  const geom = KINDS[f.kind].geom;
  const set = (p) => setF({ ...f, ...p });
  const parsed = f.coordText.split(/\n/).map((l) => l.trim()).filter(Boolean).map((l) => parseCoord(l, ctx));
  const bad = parsed.filter((p) => !p).length;
  const need = geom === 'point' ? 1 : geom === 'line' ? 2 : 3;
  const save = () => {
    if (!f.name.trim()) return toast('Įrašyk pavadinimą');
    if (bad) return toast('Yra neteisingų koordinačių eilučių');
    const coords = parsed.map((p) => [+p.lat.toFixed(6), +p.lon.toFixed(6)]);
    if (coords.length < need) return toast(`${GEOM_LABEL[geom]} reikia bent ${need} koord.`);
    const item = { id: f.id || randomId(4), name: f.name.trim(), kind: f.kind, type: geom, coords: geom === 'point' ? coords.slice(0, 1) : coords, note: f.note || '', layer: f.layer };
    editSection('map', (m) => {
      const list = m.features || [];
      const i = list.findIndex((x) => x.id === item.id);
      if (i >= 0) list[i] = item;
      else list.push(item);
      return { ...m, features: list };
    });
    toast(f.id ? 'Išsaugota' : 'Pridėta');
    onClose(item);
  };
  const changeGeom = (g) => {
    const first = kindsOf(g)[0][0];
    set({ kind: first, layer: KINDS[first].layer });
  };
  return (
    <Sheet title={f.id ? 'Redaguoti' : 'Naujas ženklas'} onClose={() => onClose(null)}>
      <div class="stack">
        {!f.id && <Seg value={geom} onChange={changeGeom} options={Object.entries(GEOM_LABEL).map(([value, label]) => ({ value, label }))} />}
        <div class="sym-grid">
          {kindsOf(geom).map(([k, def]) => (
            <button type="button" class={f.kind === k ? 'on' : ''} onClick={() => set({ kind: k, layer: def.layer })}>
              <Sym kind={k} />
              <span>{def.label}</span>
            </button>
          ))}
        </div>
        <Field label="Pavadinimas" value={f.name} onInput={(v) => set({ name: v })} placeholder={geom === 'point' ? 'OBJ A, SP1, AA0101, CCP…' : geom === 'line' ? 'PL ALFA, LD MAX, ŽV-1…' : 'OR, OBJ B, NZ…'} />
        <Select label="Sluoksnis" value={f.layer} onChange={(v) => set({ layer: v })} options={Object.entries(LAYERS).map(([value, label]) => ({ value, label }))} />
        <Field
          label={geom === 'point' ? 'Koordinatės' : `Taškai eilės tvarka (po vieną eilutėje, ${need}+)`}
          multiline
          rows={geom === 'point' ? 1 : 4}
          mono
          value={f.coordText}
          onInput={(v) => set({ coordText: v })}
          hint={`35U LA 80916 30589 · LA 8091 3058 · trumpai 809 305 (bus ${toMGRS(ctx.lat, ctx.lon).split(' ').slice(0, 2).join(' ')}) · 54.4091, 25.1652`}
        />
        {f.coordText.trim() && (
          <small class={bad ? '' : 'mono'} style={bad ? 'color:var(--bad)' : ''}>
            {bad ? `Neatpažinta eilučių: ${bad}` : parsed.map((p) => toMGRS(p.lat, p.lon)).join(' → ')}
          </small>
        )}
        <div class="btn-row">
          <button class="btn-sm" onClick={() => onDraw(f)}>
            <Icon name="target" size={16} /> Žymėti žemėlapyje
          </button>
          <button class="btn-sm" onClick={() => set({ coordText: (geom === 'point' ? '' : f.coordText.trim() + (f.coordText.trim() ? '\n' : '')) + toMGRS(ctx.lat, ctx.lon) })}>
            + Žemėlapio centras
          </button>
        </div>
        <Field label="Pastaba" multiline rows={2} value={f.note} onInput={(v) => set({ note: v })} />
        <button class="btn-primary" onClick={save}>
          {f.id ? 'Išsaugoti' : 'Pridėti'}
        </button>
      </div>
    </Sheet>
  );
}

function FeatureSheet({ f, myPos, editable, onEdit, onClose }) {
  const k = kindOf(f.kind);
  return (
    <Sheet title={f.name} onClose={onClose}>
      <div class="stack">
        <div class="row">
          <Sym kind={f.kind} size={30} />
          <div class="grow">
            <div style="font-weight:700">{k.label}</div>
            <small>{LAYERS[f.layer]}</small>
          </div>
        </div>
        {f.type === 'line' && <div class="chip">Ilgis: {fmtDist(lineLength(f.coords))}</div>}
        {f.type === 'area' && <div class="chip">Plotas: {areaHa(f.coords).toFixed(1)} ha · perimetras {fmtDist(lineLength([...f.coords, f.coords[0]]))}</div>}
        <div class="stack tight">
          {f.coords.map((c, i) => (
            <button class="btn-ghost" style="justify-content:flex-start" onClick={async () => (await copyText(toMGRS(c[0], c[1])), toast('Nukopijuota'))}>
              <span class="mono" style="font-size:17px">
                {f.coords.length > 1 ? `${i + 1}. ` : ''}
                {toMGRS(c[0], c[1])}
              </span>
              <Icon name="copy" size={16} />
            </button>
          ))}
        </div>
        {f.note && <p class="pre">{f.note}</p>}
        <Rel from={myPos} f={f} />
        {editable && (
          <div class="btn-row">
            <button onClick={onEdit}>
              <Icon name="edit" /> Redaguoti
            </button>
            <button
              class="btn-danger"
              onClick={() => {
                if (!confirm(`Pašalinti „${f.name}“?`)) return;
                editSection('map', (m) => ({ ...m, features: (m.features || []).filter((x) => x.id !== f.id) }));
                onClose();
              }}
            >
              <Icon name="trash" /> Pašalinti
            </button>
          </div>
        )}
      </div>
    </Sheet>
  );
}

// ---------- savi žemėlapiai (paveikslėliai) ----------
function OverlayUpload({ ctx, onClose }) {
  const [file, setFile] = useState(null);
  const [img, setImg] = useState(null); // { url, w, h, blob }
  const [name, setName] = useState('');
  const [mode, setMode] = useState('corners');
  const [nw, setNw] = useState('');
  const [se, setSe] = useState('');
  const [pts, setPts] = useState([]); // [{x,y,text}]
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const fl = e.currentTarget.files?.[0];
    if (!fl) return;
    setBusy(true);
    try {
      const { blob, w, h } = await prepareImage(fl);
      setImg({ url: URL.createObjectURL(blob), w, h, blob });
      setFile(fl);
      setName(fl.name.replace(/\.\w+$/, ''));
    } catch {
      toast('Nepavyko atidaryti paveikslėlio');
    } finally {
      setBusy(false);
    }
  };

  const onImgClick = (e) => {
    if (mode !== 'points' || pts.length >= 2 && pts.every((p) => p.text)) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * img.w;
    const y = ((e.clientY - r.top) / r.height) * img.h;
    const next = pts.length >= 2 ? [pts[0], { x, y, text: '' }] : [...pts, { x, y, text: '' }];
    setPts(next);
  };

  const bounds = () => {
    if (mode === 'corners') {
      const a = parseCoord(nw, ctx);
      const b = parseCoord(se, ctx);
      if (!a || !b) return null;
      return [[Math.min(a.lat, b.lat), Math.min(a.lon, b.lon)], [Math.max(a.lat, b.lat), Math.max(a.lon, b.lon)]];
    }
    if (pts.length < 2) return null;
    const [p1, p2] = pts;
    const c1 = parseCoord(p1.text, ctx);
    const c2 = parseCoord(p2.text, ctx);
    if (!c1 || !c2 || Math.abs(p2.x - p1.x) < 20 || Math.abs(p2.y - p1.y) < 20) return null;
    const lonPx = (c2.lon - c1.lon) / (p2.x - p1.x);
    const latPx = (c2.lat - c1.lat) / (p2.y - p1.y);
    if (lonPx <= 0 || latPx >= 0) return null;
    const west = c1.lon - p1.x * lonPx;
    const north = c1.lat - p1.y * latPx;
    return [[north + img.h * latPx, west], [north, west + img.w * lonPx]];
  };

  const save = async () => {
    const b = bounds();
    if (!b) return toast(mode === 'corners' ? 'Įvesk abiejų kampų koordinates' : 'Pažymėk 2 taškus (įstrižai) ir įvesk jų koordinates');
    if (!name.trim()) return toast('Įrašyk pavadinimą');
    const id = randomId(5);
    await putAsset(id, img.blob);
    editSection('map', (m) => ({ ...m, overlays: [...(m.overlays || []), { id, name: name.trim(), bounds: b, w: img.w, h: img.h, size: img.blob.size }] }));
    const s = getState();
    setState({ settings: { ...s.settings, overlays: { ...(s.settings.overlays || {}), [id]: { on: true, op: 0.85 } } } });
    toast('Žemėlapis pridėtas');
    onClose(b);
  };

  return (
    <Sheet title="Įkelti žemėlapį" onClose={() => onClose(null)} wide>
      <div class="stack">
        {!img ? (
          <>
            <p class="muted" style="margin:0">Nuotrauka ar ekrano kopija: topografinis lapas, kuopos skaidrė (C priedas), schema. Šiaurė turi būti viršuje.</p>
            <label class="btn btn-primary btn-block">
              <Icon name="upload" /> {busy ? 'Ruošiama…' : 'Pasirinkti paveikslėlį'}
              <input type="file" accept="image/*" class="hide" onChange={pick} />
            </label>
          </>
        ) : (
          <>
            <Field label="Pavadinimas" value={name} onInput={setName} />
            <Seg value={mode} onChange={(v) => (setMode(v), setPts([]))} options={[{ value: 'corners', label: 'Kampų koordinatės' }, { value: 'points', label: '2 taškai paveiksle' }]} />
            {mode === 'corners' ? (
              <>
                <small>Įvesk paveikslėlio viršutinio kairiojo ir apatinio dešiniojo kampo koordinates.</small>
                <Field label="ŠV kampas (viršus kairė)" value={nw} onInput={setNw} mono />
                <Field label="PR kampas (apačia dešinė)" value={se} onInput={setSe} mono />
              </>
            ) : (
              <small>Bakstelk paveiksle 2 taškus, kurių koordinates žinai (pvz. tinklelio sankirtas ar objektus), geriausia įstrižai vienas nuo kito, ir įvesk jų koordinates.</small>
            )}
            <div style="position:relative;line-height:0;border:1px solid var(--line);border-radius:8px;overflow:hidden">
              <img src={img.url} style="width:100%;height:auto;cursor:crosshair" onClick={onImgClick} alt="" />
              {pts.map((p, i) => (
                <div style={{ position: 'absolute', left: `${(p.x / img.w) * 100}%`, top: `${(p.y / img.h) * 100}%`, transform: 'translate(-50%,-50%)', width: '26px', height: '26px', borderRadius: '50%', border: '3px solid #ff1744', background: 'rgba(255,23,68,.25)', color: '#fff', font: '700 12px/20px system-ui', textAlign: 'center' }}>{i + 1}</div>
              ))}
            </div>
            {mode === 'points' &&
              pts.map((p, i) => (
                <Field label={`${i + 1} taško koordinatės`} value={p.text} mono onInput={(v) => setPts(pts.map((x, j) => (j === i ? { ...x, text: v } : x)))} />
              ))}
            <small>
              {img.w}×{img.h} px · {(img.blob.size / 1048576).toFixed(1)} MB
            </small>
            <button class="btn-primary" onClick={save}>
              Išsaugoti žemėlapį
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}

function LayersSheet({ base, setBase, features, overlays, prefs, editable, onUpload, onClose }) {
  const s = useStore();
  const off = s.settings.mapLayersOff || [];
  const toggleLayer = (k) => setState({ settings: { ...s.settings, mapLayersOff: off.includes(k) ? off.filter((x) => x !== k) : [...off, k] } });
  const setOv = (id, patch) => setState({ settings: { ...s.settings, overlays: { ...(s.settings.overlays || {}), [id]: { on: true, op: 0.85, ...(s.settings.overlays?.[id] || {}), ...patch } } } });
  const [have, setHave] = useState({});
  useEffect(() => {
    let alive = true;
    const check = async () => {
      const h = {};
      for (const o of overlays) h[o.id] = !!(await getAsset(o.id));
      alive && setHave(h);
    };
    check();
    const off = onAssetsChanged(check);
    return () => ((alive = false), off());
  }, [overlays.length]);

  return (
    <Sheet title="Žemėlapiai ir sluoksniai" onClose={onClose}>
      <div class="stack">
        <div>
          <div class="kicker" style="margin-bottom:6px">Pagrindas</div>
          <Seg value={base} onChange={setBase} options={Object.entries(BASES).map(([value, l]) => ({ value, label: l.label }))} />
          <small style="display:block;margin-top:6px">Interneto žemėlapio plytelės išsaugomos telefone tik tas, kurias peržiūrėjai turėdamas ryšį.</small>
        </div>

        <div>
          <div class="row between" style="margin-bottom:6px">
            <div class="kicker">Savi žemėlapiai ({overlays.length})</div>
            {editable && (
              <button class="btn-sm btn-primary" onClick={onUpload}>
                <Icon name="plus" size={14} /> Įkelti
              </button>
            )}
          </div>
          {!overlays.length && <small>Nėra. {editable ? 'Įkelk nuotrauką ar skaidrę – veiks be interneto.' : ''}</small>}
          <div class="stack tight">
            {overlays.map((o) => {
              const p = { on: true, op: 0.85, ...(prefs[o.id] || {}) };
              return (
                <div class="card tight">
                  <div class="row">
                    <input type="checkbox" checked={p.on} onChange={(e) => setOv(o.id, { on: e.currentTarget.checked })} />
                    <div class="grow">
                      <div style="font-weight:700">{o.name}</div>
                      <small>{have[o.id] ? `${(o.size / 1048576).toFixed(1)} MB · telefone` : 'dar neparsisiųstas'}</small>
                    </div>
                    {have[o.id] && (
                      <button class="icon-btn" aria-label="Siųsti failu" onClick={async () => shareFile(await sealAsset(o), `${o.name.replace(/[^\wąčęėįšųūž]+/gi, '_')}.burys`)}>
                        <Icon name="share" size={18} />
                      </button>
                    )}
                    {editable && (
                      <button
                        class="icon-btn"
                        aria-label="Pašalinti"
                        onClick={async () => {
                          if (!confirm(`Pašalinti žemėlapį „${o.name}“?`)) return;
                          editSection('map', (m) => ({ ...m, overlays: (m.overlays || []).filter((x) => x.id !== o.id) }));
                          await delAsset(o.id);
                        }}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    )}
                  </div>
                  <label class="row" style="margin-top:6px;font-size:13px;color:var(--muted)">
                    Permatomumas
                    <input type="range" min="0.2" max="1" step="0.05" value={p.op} onInput={(e) => setOv(o.id, { op: +e.currentTarget.value })} style="min-height:0;padding:0" />
                  </label>
                </div>
              );
            })}
          </div>
          {overlays.some((o) => !have[o.id]) && (
            <button class="btn-sm" style="margin-top:8px" onClick={async () => toast(`Parsisiųsta: ${await fetchMissingAssets()}`)}>
              <Icon name="download" size={14} /> Parsisiųsti trūkstamus
            </button>
          )}
        </div>

        <div>
          <div class="kicker" style="margin-bottom:6px">Ženklų sluoksniai</div>
          <div class="list">
            {Object.entries(LAYERS).map(([k, label]) => {
              const n = features.filter((f) => f.layer === k).length;
              return (
                <label class="row" style="padding:10px 14px">
                  <input type="checkbox" checked={!off.includes(k)} onChange={() => toggleLayer(k)} />
                  <span class="grow">{label}</span>
                  <small>{n}</small>
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </Sheet>
  );
}

// ---------- pagrindinis ----------
export function MapView() {
  const s = useStore();
  const editable = can('map', s);
  const features = (s.pkg.sections.map.data.features || []).map(normalize);
  const overlays = overlaysOf(s.pkg);
  const off = s.settings.mapLayersOff || [];
  const prefs = s.settings.overlays || {};
  const visible = features.filter((f) => !off.includes(f.layer));

  const el = useRef();
  const mapRef = useRef();
  const featRef = useRef();
  const ovRef = useRef();
  const drawRef = useRef();
  const baseRef = useRef();
  const meRef = useRef();
  const [base, setBase] = useState(() => {
    try {
      return localStorage.getItem('burys:base') || 'topo';
    } catch {
      return 'topo';
    }
  });
  const [gps, setGps] = useState(false);
  const { pos, err } = useGeo(gps);
  const [ctr, setCtr] = useState({ lat: 54.9, lng: 23.9, z: 7 });
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState(null);
  const [draw, setDraw] = useState(null); // { form, pts }
  const [sheet, setSheet] = useState(null); // 'layers' | 'list' | 'upload'
  const [assetTick, setAssetTick] = useState(0);
  const drawState = useRef(null);
  drawState.current = draw;

  useEffect(() => onAssetsChanged(() => setAssetTick((x) => x + 1)), []);
  useEffect(() => {
    fetchMissingAssets();
  }, [overlays.length]);

  // žemėlapio sukūrimas
  useEffect(() => {
    const map = L.map(el.current, { zoomControl: false, attributionControl: false });
    L.control.attribution({ prefix: '<a href="https://leafletjs.com">Leaflet</a>' }).addTo(map);
    mapRef.current = map;
    ovRef.current = L.layerGroup().addTo(map);
    featRef.current = L.layerGroup().addTo(map);
    drawRef.current = L.layerGroup().addTo(map);
    const pts = (features.length ? features.flatMap((f) => f.coords) : overlays.flatMap((o) => o.bounds)).map((c) => ({ lat: c[0], lon: c[1] }));
    const bb = bboxOf(pts);
    if (bb) map.fitBounds(bb, { padding: [40, 40], maxZoom: 15 });
    else map.setView([54.9, 23.9], 7);
    const upd = () => {
      setCtr({ ...map.getCenter(), z: map.getZoom() });
      el.current?.classList.toggle('far', map.getZoom() < 13);
    };
    map.on('moveend', upd);
    map.on('click', (e) => {
      const d = drawState.current;
      if (!d) return;
      const geom = KINDS[d.form.kind].geom;
      const p = [e.latlng.lat, e.latlng.lng];
      setDraw({ ...d, pts: geom === 'point' ? [p] : [...d.pts, p] });
    });
    upd();
    setTimeout(() => map.invalidateSize(), 50);
    return () => map.remove();
  }, []);

  // pagrindas
  useEffect(() => {
    const map = mapRef.current;
    if (baseRef.current) map.removeLayer(baseRef.current);
    baseRef.current = null;
    const b = BASES[base];
    if (b?.url) {
      baseRef.current = L.tileLayer(b.url, { ...b.opts, crossOrigin: true }).addTo(map);
      baseRef.current.bringToBack();
    }
    try {
      localStorage.setItem('burys:base', base);
    } catch {}
  }, [base]);

  // savi žemėlapiai
  useEffect(() => {
    let alive = true;
    const urls = [];
    (async () => {
      const g = ovRef.current;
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
      g.clearLayers();
      layers.forEach((l) => l.addTo(g));
    })();
    return () => {
      alive = false;
      setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 1000);
    };
  }, [JSON.stringify(overlays), JSON.stringify(prefs), assetTick]);

  // ženklai
  useEffect(() => {
    const g = featRef.current;
    g.clearLayers();
    const order = { area: 0, line: 1, point: 2 };
    for (const f of [...visible].sort((a, b) => order[a.type] - order[b.type])) {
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
      layer.on('click', (e) => {
        if (drawState.current) return;
        L.DomEvent.stopPropagation(e);
        setSel(f);
      });
      layer.addTo(g);
    }
  }, [JSON.stringify(visible)]);

  // piešimo peržiūra
  useEffect(() => {
    const g = drawRef.current;
    g.clearLayers();
    if (!draw) return;
    const geom = KINDS[draw.form.kind].geom;
    if (draw.pts.length >= 2) {
      if (geom === 'area') L.polygon(draw.pts, { ...areaStyle(draw.form.kind), dashArray: '4 4' }).addTo(g);
      else L.polyline(draw.pts, { ...lineStyle(draw.form.kind), dashArray: '4 4' }).addTo(g);
    }
    draw.pts.forEach((p, i) => L.circleMarker(p, { radius: 7, color: '#fff', weight: 2, fillColor: '#ff1744', fillOpacity: 1 }).bindTooltip(String(i + 1), { permanent: true, direction: 'top', className: 'feat-label' }).addTo(g));
  }, [draw]);

  // mano vieta
  useEffect(() => {
    const map = mapRef.current;
    if (!pos) {
      if (meRef.current) map.removeLayer(meRef.current);
      meRef.current = null;
      return;
    }
    if (!meRef.current) {
      meRef.current = L.marker([pos.lat, pos.lon], { interactive: false, icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(map);
      map.setView([pos.lat, pos.lon], Math.max(map.getZoom(), 15));
    } else meRef.current.setLatLng([pos.lat, pos.lon]);
  }, [pos]);

  // Trumpoms koordinatėms (809 305) zona ir 100 km kvadratas imami iš rodomos vietovės,
  // o kai žemėlapis atitolintas – iš jau pažymėtų ženklų vidurio.
  const known = [...features.flatMap((f) => f.coords), ...overlays.flatMap((o) => o.bounds)];
  const ctx =
    ctr.z >= 10 || !known.length
      ? { lat: ctr.lat, lon: ctr.lng }
      : { lat: known.reduce((a, c) => a + c[0], 0) / known.length, lon: known.reduce((a, c) => a + c[1], 0) / known.length };
  const ref = pos || ctx;
  const newForm = () => ({ id: null, name: '', kind: 'OBJ', layer: KINDS.OBJ.layer, coordText: toMGRS(ctr.lat, ctr.lng), note: '' });
  const editForm = (f) => ({ id: f.id, name: f.name, kind: f.kind, layer: f.layer, coordText: coordsToText(f.coords), note: f.note || '' });
  const drawGeom = draw ? KINDS[draw.form.kind].geom : null;
  const finishDraw = () => {
    const text = coordsToText(draw.pts);
    setForm({ ...draw.form, coordText: text || draw.form.coordText });
    setDraw(null);
  };

  return (
    <div class="map-wrap">
      <div id="map" ref={el} />
      <svg class="crosshair" viewBox="0 0 34 34" style={{ color: s.settings.theme === 'day' ? '#000' : '#fff' }}>
        <path d="M17 2v10M17 22v10M2 17h10M22 17h10" stroke="currentColor" stroke-width="2" />
      </svg>
      <div class="map-info">
        {pos && !draw ? (
          <>
            <div class="mono" style="font-weight:800;font-size:15px">{toMGRS(pos.lat, pos.lon)}</div>
            <small>Mano vieta · ±{Math.round(pos.acc)} m</small>
          </>
        ) : (
          <>
            <div class="mono" style="font-weight:800;font-size:15px">{toMGRS(ctr.lat, ctr.lng)}</div>
            <small>{draw ? `Žymima: ${KINDS[draw.form.kind].label}` : err || 'Kryžiukas – žemėlapio centras'}</small>
          </>
        )}
      </div>
      {!draw && (
        <div class="map-tools">
          <button class={gps ? 'btn-primary' : ''} aria-label="GPS" onClick={() => (gps && pos ? mapRef.current.setView([pos.lat, pos.lon], Math.max(mapRef.current.getZoom(), 15)) : setGps(!gps))}>
            <Icon name="gps" />
          </button>
          <button aria-label="Sluoksniai" onClick={() => setSheet('layers')}>
            <Icon name="layers" />
          </button>
          <button aria-label="Sąrašas" onClick={() => setSheet('list')}>
            <Icon name="list" />
          </button>
          {editable && (
            <button aria-label="Pridėti" onClick={() => setForm(newForm())}>
              <Icon name="plus" />
            </button>
          )}
        </div>
      )}
      {draw && (
        <div class="draw-bar">
          <div class="row between" style="margin-bottom:8px">
            <b>
              {GEOM_LABEL[drawGeom]}: {draw.pts.length} {drawGeom === 'point' ? '' : `(min. ${drawGeom === 'line' ? 2 : 3})`}
            </b>
            <small>Bakstelk žemėlapyje</small>
          </div>
          <div class="btn-row">
            <button class="btn-sm" onClick={() => setDraw({ ...draw, pts: drawGeom === 'point' ? [[ctr.lat, ctr.lng]] : [...draw.pts, [ctr.lat, ctr.lng]] })}>
              + Kryžiukas
            </button>
            <button class="btn-sm" disabled={!draw.pts.length} onClick={() => setDraw({ ...draw, pts: draw.pts.slice(0, -1) })}>
              Atšaukti tašką
            </button>
            <button class="btn-sm" onClick={() => (setForm(draw.form), setDraw(null))}>
              Nutraukti
            </button>
            <button class="btn-sm btn-primary" onClick={finishDraw}>
              Baigti
            </button>
          </div>
        </div>
      )}

      {sel && !form && <FeatureSheet f={sel} myPos={pos} editable={editable} onEdit={() => (setForm(editForm(sel)), setSel(null))} onClose={() => setSel(null)} />}
      {form && (
        <FeatureForm
          initial={form}
          ctx={ctx}
          onDraw={(f) => {
            const geom = KINDS[f.kind].geom;
            const existing = f.coordText.split(/\n/).map((l) => parseCoord(l, ctx)).filter(Boolean).map((p) => [p.lat, p.lon]);
            setDraw({ form: f, pts: geom === 'point' ? [] : existing });
            setForm(null);
          }}
          onClose={(item) => {
            setForm(null);
            if (!item) return;
            const map = mapRef.current;
            if (item.type === 'point') map.setView(item.coords[0], Math.max(map.getZoom(), 14));
            else map.fitBounds(item.coords, { padding: [50, 50], maxZoom: 16 });
          }}
        />
      )}
      {sheet === 'layers' && <LayersSheet base={base} setBase={setBase} features={features} overlays={overlays} prefs={prefs} editable={editable} onUpload={() => setSheet('upload')} onClose={() => setSheet(null)} />}
      {sheet === 'upload' && (
        <OverlayUpload
          ctx={ctx}
          onClose={(b) => {
            setSheet(null);
            if (b) mapRef.current.fitBounds(b, { padding: [20, 20] });
          }}
        />
      )}
      {sheet === 'list' && (
        <Sheet title={`Ženklai (${features.length})`} onClose={() => setSheet(null)}>
          <small style="display:block;margin-bottom:8px">Atstumas ir azimutas nuo {pos ? 'tavo vietos' : 'žemėlapio centro'}.</small>
          {Object.entries(LAYERS).map(([lk, ll]) => {
            const list = features.filter((f) => f.layer === lk);
            if (!list.length) return null;
            return (
              <>
                <div class="section-title">{ll}</div>
                <div class="list">
                  {list.map((f) => {
                    const c = center(f);
                    return (
                      <button
                        class="li"
                        onClick={() => {
                          setSheet(null);
                          if (f.type === 'point') mapRef.current.setView([c.lat, c.lon], Math.max(mapRef.current.getZoom(), 15));
                          else mapRef.current.fitBounds(f.coords, { padding: [40, 40], maxZoom: 16 });
                          setSel(f);
                        }}
                      >
                        <Sym kind={f.kind} size={24} />
                        <div class="grow">
                          <div style="font-weight:700">{f.name}</div>
                          <small class={f.type === 'point' ? 'mono' : ''}>{f.type === 'point' ? toMGRS(c.lat, c.lon) : `${kindOf(f.kind).label} · ${f.type === 'line' ? fmtDist(lineLength(f.coords)) : areaHa(f.coords).toFixed(1) + ' ha'}`}</small>
                        </div>
                        <div style="text-align:right">
                          <div class="mono">{fmtDist(distance(ref, c))}</div>
                          <small class="mono">{String(toMils(bearing(ref, c))).padStart(4, '0')}</small>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            );
          })}
          {!features.length && <div class="banner center muted">Ženklų nėra.</div>}
        </Sheet>
      )}
    </div>
  );
}

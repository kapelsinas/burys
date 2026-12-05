// Mano koordinačių rinkiniai: asmeniniai taškų sąrašai (tik šiame telefone), rodomi žemėlapyje.
// BV gali rinkinį perkelti į bendrą būrio žemėlapį.
import { useState } from 'preact/hooks';
import L from 'leaflet';
import { useStore, updateLocal } from '../lib/store.js';
import { Sheet, Field, Icon, toast } from './ui.jsx';
import { CoordField, parseIn } from './MapPicker.jsx';
import { can, editSection } from '../lib/hooks.js';
import { toMGRS, parseCoord } from '../lib/geo.js';
import { randomId } from '../lib/crypto.js';
import { shareText } from '../lib/sync.js';
import { KINDS, kindsOf } from '../lib/symbols.js';

const COORD_IN_LINE = /(\d{1,2}[C-X]\s?[A-Z]{2}\s?\d{2,5}\s?\d{2,5}|[A-Z]{2}\s?\d{2,5}\s?\d{2,5}|-?\d{1,2}[.,]\d+\s*[,; ]\s*-?\d{1,3}[.,]\d+|\b\d{3,5}\s\d{3,5}\b)/;

// „OBJ A; 35U LA 80916 30589“, „KT-3 LA 8100 3050“, „54.40, 25.16“
export function parsePackText(text, ctx) {
  const out = [];
  const bad = [];
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const m = line.match(COORD_IN_LINE);
    const p = m && parseCoord(m[1], ctx);
    if (!p) return bad.push(i + 1);
    const name = (line.slice(0, m.index) + ' ' + line.slice(m.index + m[1].length)).replace(/[;\t]+/g, ' ').replace(/^[\s,–-]+|[\s,–-]+$/g, '').replace(/\s+/g, ' ').trim() || `T${out.length + 1}`;
    out.push({ id: randomId(3), name, lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) });
  });
  return { points: out, bad };
}

export const packText = (pk) => [`# ${pk.name}`, ...pk.points.map((p) => `${p.name}; ${toMGRS(p.lat, p.lon)}`)].join('\n');

export function drawPacks(group, packs) {
  group.clearLayers();
  for (const pk of packs.filter((x) => x.on !== false)) {
    for (const p of pk.points) {
      L.marker([p.lat, p.lon], {
        interactive: false,
        icon: L.divIcon({ className: '', html: '<div class="pack-pin"></div>', iconSize: [14, 14], iconAnchor: [7, 7] })
      })
        .bindTooltip(p.name, { permanent: true, direction: 'right', className: 'feat-label pack-label', offset: [8, 0] })
        .addTo(group);
    }
  }
}

const setPacks = (fn) => updateLocal((l) => ({ ...l, packs: fn(l.packs || []) }));

function PackDetail({ pk, ctx, onGoto, onBack }) {
  const s = useStore();
  const isBV = can('map', s);
  const [name, setName] = useState('');
  const [coord, setCoord] = useState('');
  const [paste, setPaste] = useState('');
  const [kind, setKind] = useState('PT');
  const patch = (fn) => setPacks((list) => list.map((x) => (x.id === pk.id ? fn(structuredClone(x)) : x)));

  const add = () => {
    const p = parseIn(s.pkg, coord) || parseCoord(coord, ctx);
    if (!p) return toast('Neteisingos koordinatės');
    patch((x) => (x.points.push({ id: randomId(3), name: name.trim() || `T${x.points.length + 1}`, lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) }), x));
    setName('');
    setCoord('');
  };

  const importText = () => {
    const { points, bad } = parsePackText(paste, ctx);
    if (!points.length) return toast('Neatpažinta nė viena eilutė');
    patch((x) => ((x.points = [...x.points, ...points]), x));
    setPaste('');
    toast(`Pridėta: ${points.length}${bad.length ? ` · neatpažinta eil. Nr. ${bad.join(', ')}` : ''}`);
  };

  return (
    <Sheet title={pk.name} onClose={onBack}>
      <div class="stack">
        <Field label="Pavadinimas" value={pk.name} onInput={(v) => patch((x) => ((x.name = v), x))} />
        <div class="list">
          {pk.points.map((p) => (
            <div class="row">
              <button class="li grow" onClick={() => onGoto(p)} style="padding:0">
                <div class="grow">
                  <div style="font-weight:700">{p.name}</div>
                  <small class="mono">{toMGRS(p.lat, p.lon)}</small>
                </div>
              </button>
              <button class="icon-btn sm" aria-label={`Pašalinti ${p.name}`} onClick={() => patch((x) => ((x.points = x.points.filter((y) => y.id !== p.id)), x))}>
                <Icon name="x" size={14} />
              </button>
            </div>
          ))}
          {!pk.points.length && <small>Taškų dar nėra.</small>}
        </div>

        <div class="card tight stack tight">
          <b>Pridėti tašką</b>
          <Field label="Pavadinimas" value={name} onInput={setName} placeholder="KT-1, vandens taškas…" />
          <CoordField label="Koordinatės" value={coord} onInput={setCoord} withName={false} />
          <button class="btn-primary btn-sm" onClick={add}>
            <Icon name="plus" size={14} /> Pridėti
          </button>
        </div>

        <details>
          <summary class="muted" style="cursor:pointer;padding:4px 0">Įklijuoti sąrašą</summary>
          <div class="stack tight" style="margin-top:8px">
            <textarea rows={5} value={paste} onInput={(e) => setPaste(e.currentTarget.value)} placeholder={'OBJ A; 35U LA 80916 30589\nKT-1; LA 8100 3050\nVanduo; 54.4061, 25.1598'} />
            <button class="btn-sm" onClick={importText}>
              Pridėti iš teksto
            </button>
          </div>
        </details>

        <div class="btn-row">
          <button class="btn-sm" onClick={async () => (await shareText(packText(pk), pk.name)) === 'copied' && toast('Nukopijuota')}>
            <Icon name="share" size={14} /> Siųsti tekstu
          </button>
          <button
            class="btn-sm btn-danger"
            onClick={() => {
              if (!confirm(`Ištrinti rinkinį „${pk.name}“?`)) return;
              setPacks((list) => list.filter((x) => x.id !== pk.id));
              onBack();
            }}
          >
            <Icon name="trash" size={14} /> Ištrinti
          </button>
        </div>

        {isBV && pk.points.length > 0 && (
          <div class="card tight stack tight">
            <b>Į būrio žemėlapį</b>
            <small>Taškai taps bendrais ženklais, kuriuos matys visi.</small>
            <select value={kind} onChange={(e) => setKind(e.currentTarget.value)}>
              {kindsOf('point').map(([k, d]) => (
                <option value={k}>{d.label}</option>
              ))}
            </select>
            <button
              class="btn-sm"
              onClick={() => {
                editSection('map', (m) => ({ ...m, features: [...(m.features || []), ...pk.points.map((p) => ({ id: randomId(4), name: p.name, kind, type: 'point', coords: [[p.lat, p.lon]], note: '', layer: KINDS[kind].layer }))] }));
                toast(`Perkelta: ${pk.points.length}`);
              }}
            >
              Perkelti {pk.points.length} tšk.
            </button>
          </div>
        )}
      </div>
    </Sheet>
  );
}

export function PacksSheet({ ctx, onGoto, onClose }) {
  const s = useStore();
  const packs = s.local.packs || [];
  const [open, setOpen] = useState(null);
  const pk = packs.find((x) => x.id === open);
  if (pk) return <PackDetail pk={pk} ctx={ctx} onGoto={(p) => (onGoto(p), onClose())} onBack={() => setOpen(null)} />;
  return (
    <Sheet title="Mano koordinačių rinkiniai" onClose={onClose}>
      <div class="stack">
        <small>Saugoma tik šiame telefone. Rodoma žemėlapyje geltonais taškais.</small>
        <div class="list">
          {packs.map((x) => (
            <div class="row">
              <input type="checkbox" aria-label={`Rodyti ${x.name}`} checked={x.on !== false} onChange={(e) => setPacks((list) => list.map((y) => (y.id === x.id ? { ...y, on: e.currentTarget.checked } : y)))} />
              <button class="li grow" style="padding:0" onClick={() => setOpen(x.id)}>
                <div class="grow">
                  <div style="font-weight:700">{x.name}</div>
                  <small>{x.points.length} tšk.</small>
                </div>
                <Icon name="chev" size={16} />
              </button>
            </div>
          ))}
          {!packs.length && <small>Rinkinių dar nėra.</small>}
        </div>
        <button
          class="btn-primary"
          onClick={() => {
            const id = randomId(3);
            setPacks((list) => [...list, { id, name: `Rinkinys ${list.length + 1}`, on: true, points: [] }]);
            setOpen(id);
          }}
        >
          <Icon name="plus" /> Naujas rinkinys
        </button>
      </div>
    </Sheet>
  );
}

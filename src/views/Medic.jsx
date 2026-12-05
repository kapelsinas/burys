import { useState } from 'preact/hooks';
import { useStore, updateLocal } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Select, Seg, Icon, Sheet, Collapse, toast } from '../components/ui.jsx';
import { members, unitById } from '../lib/pkg.js';
import { toMGRS, hhmm, toDTG } from '../lib/geo.js';
import { randomId } from '../lib/crypto.js';
import { shareText } from '../lib/sync.js';
import { medevacDraftFrom } from './Reports.jsx';
import { go } from '../lib/hooks.js';

const MECH = ['Šūvis', 'Sprogimas / skeveldros', 'Kritimas', 'Nudegimas', 'Hipotermija', 'Kita'];
const PRIO = [['A', 'A – neatidėliotinas (2 val.)'], ['B', 'B – chirurginis (2 val.)'], ['C', 'C – skubus (4 val.)'], ['D', 'D – įprastas (24 val.)'], ['E', 'E – pagal galimybes']];
const NAT = [['A', 'LT karys'], ['B', 'LT civilis'], ['C', 'ne LT karys'], ['D', 'ne LT civilis'], ['E', 'belaisvis']];

const cardText = (c, pkg) =>
  [
    `SUŽEISTASIS – ${c.name || 'nežinomas'}${c.unit ? ' (' + c.unit + ')' : ''}`,
    `Laikas: ${toDTG(new Date(c.at))}`,
    `M – ${c.mech || '–'}`,
    `I – ${c.injury || '–'}`,
    `S – sąmonė ${c.avpu || '?'}${c.vitals ? ', ' + c.vitals : ''}`,
    `T – ${c.treat || '–'}${c.tq ? `; TURNIKETAS ${c.tqAt || ''}` : ''}`,
    `Skuba: ${c.prio} · ${c.litter ? 'gulintis (N)' : 'sėdintis (A)'} · ${NAT.find((n) => n[0] === c.nat)?.[1] || ''}`
  ].join('\n');

function CasSheet({ c, pkg, onClose }) {
  const [f, setF] = useState({ ...c });
  const set = (p) => setF({ ...f, ...p });
  const save = (extra = {}) => {
    const next = { ...f, ...extra };
    updateLocal((l) => {
      const i = l.casualties.findIndex((x) => x.id === next.id);
      if (i >= 0) l.casualties[i] = next;
      else l.casualties.unshift(next);
      return l;
    });
    onClose();
  };
  const all = members(pkg);
  return (
    <Sheet title={c.name || 'Naujas sužeistasis'} onClose={() => save()}>
      <div class="stack">
        <label class="field">
          Kas
          <select
            value={f.memberId || ''}
            onChange={(e) => {
              const m = all.find((x) => x.id === e.currentTarget.value);
              set({ memberId: m?.id || '', name: m?.name || f.name, unit: m ? unitById(pkg, m.unitId)?.name : f.unit });
            }}
          >
            <option value="">– ne iš būrio / nežinomas –</option>
            {all.map((m) => (
              <option value={m.id}>{m.name}</option>
            ))}
          </select>
        </label>
        {!f.memberId && <Field label="Vardas / aprašymas" value={f.name} onInput={(v) => set({ name: v })} />}
        <div class="field">
          M – mechanizmas
          <div class="seg">
            {MECH.map((m) => (
              <button class={f.mech === m ? 'on' : ''} onClick={() => set({ mech: m })}>
                {m}
              </button>
            ))}
          </div>
        </div>
        <Field label="I – sužalojimas (kur, kas)" multiline rows={2} value={f.injury} onInput={(v) => set({ injury: v })} />
        <div class="field">
          S – sąmonė (AVPU)
          <Seg value={f.avpu} onChange={(v) => set({ avpu: v })} options={['A', 'V', 'P', 'U'].map((x) => ({ value: x, label: x }))} />
        </div>
        <Field label="S – kiti požymiai (kvėpavimas, pulsas)" value={f.vitals} onInput={(v) => set({ vitals: v })} />
        <div class="row between">
          <label class="check" style="padding:0">
            <input type="checkbox" checked={f.tq} onChange={(e) => set({ tq: e.currentTarget.checked, tqAt: e.currentTarget.checked && !f.tqAt ? hhmm(new Date()) : f.tqAt })} />
            <span>
              <b>Turnikėtas</b>
            </span>
          </label>
          {f.tq && <input class="mono" style="max-width:100px" value={f.tqAt} onInput={(e) => set({ tqAt: e.currentTarget.value })} />}
        </div>
        <Field label="T – suteikta pagalba" multiline rows={2} value={f.treat} onInput={(v) => set({ treat: v })} />
        <Select label="Skuba (MEDEVAC 3 eil.)" value={f.prio} onChange={(v) => set({ prio: v })} options={PRIO.map(([value, label]) => ({ value, label }))} />
        <label class="check">
          <input type="checkbox" checked={f.litter} onChange={(e) => set({ litter: e.currentTarget.checked })} />
          <span>Gulintis – reikia neštuvų (5 eil. N)</span>
        </label>
        <Select label="Tautybė / statusas (8 eil.)" value={f.nat} onChange={(v) => set({ nat: v })} options={NAT.map(([value, label]) => ({ value, label: `${value} – ${label}` }))} />
        <Seg value={f.state} onChange={(v) => set({ state: v })} options={[{ value: 'ccp', label: 'CCP' }, { value: 'laukia', label: 'Laukia evakuacijos' }, { value: 'evakuotas', label: 'Evakuotas' }, { value: 'grįžo', label: 'Grįžo į rikiuotę' }]} />
        <div class="btn-row">
          <button class="btn-primary" onClick={() => save()}>
            Išsaugoti
          </button>
          <button onClick={() => shareText(cardText(f, pkg), 'Sužeistojo kortelė')}>
            <Icon name="share" /> Kortelė
          </button>
        </div>
        {c.id && (
          <button
            class="btn-danger btn-sm"
            onClick={() => {
              if (!confirm('Ištrinti įrašą?')) return;
              updateLocal((l) => ({ ...l, casualties: l.casualties.filter((x) => x.id !== c.id) }));
              onClose();
            }}
          >
            Ištrinti
          </button>
        )}
      </div>
    </Sheet>
  );
}

export function Medic() {
  const s = useStore();
  const pkg = s.pkg;
  const list = s.local.casualties || [];
  const [open, setOpen] = useState(null);
  const [sel, setSel] = useState([]);
  const active = list.filter((c) => c.state === 'ccp' || c.state === 'laukia');
  const ccps = (pkg.sections.map.data.features || []).filter((f) => f.kind === 'CCP');

  const newCas = () => setOpen({ id: randomId(4), at: Date.now(), memberId: '', name: '', unit: '', mech: '', injury: '', avpu: 'A', vitals: '', tq: false, tqAt: '', treat: '', prio: 'C', litter: false, nat: 'A', state: 'ccp' });

  const toMedevac = () => {
    const chosen = list.filter((c) => sel.includes(c.id));
    if (!chosen.length) return toast('Pažymėk sužeistuosius');
    const d = medevacDraftFrom(chosen);
    updateLocal((l) => ({ ...l, drafts: { ...l.drafts, medevac: { ...(l.drafts?.medevac || {}), ...d, l1: (ccps[0] && `${toMGRS(ccps[0].coords[0][0], ccps[0].coords[0][1])} (${ccps[0].name})`) || l.drafts?.medevac?.l1 || '' } } }));
    go('/raportai/medevac');
  };

  return (
    <>
      <TopBar title="Medikas" sub={`CCP: ${active.length} sužeist.`} back="/daugiau" />
      <main class="page">
        <button class="btn-primary btn-block" style="min-height:56px;font-size:17px" onClick={newCas}>
          <Icon name="plus" /> Sužeistasis
        </button>

        {ccps.length > 0 && (
          <div class="card tight" style="margin-top:12px">
            {ccps.map((f) => (
              <div class="row between">
                <b>{f.name}</b>
                <span class="mono">{toMGRS(f.coords[0][0], f.coords[0][1])}</span>
              </div>
            ))}
          </div>
        )}

        <div class="section-title">Sužeistieji ({list.length})</div>
        {list.length === 0 && <div class="banner center muted">Įrašų nėra. Įrašai saugomi tik šiame telefone.</div>}
        <div class="stack tight">
          {list.map((c) => (
            <div class="card tight">
              <div class="row">
                <input type="checkbox" checked={sel.includes(c.id)} onChange={(e) => setSel(e.currentTarget.checked ? [...sel, c.id] : sel.filter((x) => x !== c.id))} aria-label="Pažymėti MEDEVAC" />
                <button class="li grow" style="display:flex;background:none;border:0;padding:0;color:inherit;text-align:left;min-height:0" onClick={() => setOpen(c)}>
                  <div class="grow">
                    <div style="font-weight:700">
                      <span class={`chip ${c.prio <= 'B' ? 'bad' : c.prio === 'C' ? 'warn' : ''}`}>{c.prio}</span> {c.name || 'Nežinomas'}
                    </div>
                    <small>
                      {hhmm(new Date(c.at))} · {c.mech || '–'} · {c.injury || ''}
                      {c.tq ? ` · TQ ${c.tqAt}` : ''}
                    </small>
                  </div>
                  <span class="chip">{c.state}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
        {list.length > 0 && (
          <button class="btn-block" style="margin-top:12px" onClick={toMedevac}>
            <Icon name="med" /> MEDEVAC iš pažymėtų ({sel.length})
          </button>
        )}

        <div class="section-title">Atmintinė</div>
        <Collapse title="MARCH – pagalbos eiliškumas">
          <ol style="margin:0;padding-left:18px">
            <li><b>M</b> – masyvus kraujavimas: turnikėtas aukštai ir stipriai, įrašyti laiką; kitur – spaudžiamasis tvarstis, tamponada.</li>
            <li><b>A</b> – kvėpavimo takai: atverti, be sąmonės – šoninė padėtis.</li>
            <li><b>R</b> – kvėpavimas: krūtinės žaizda – uždengti, stebėti.</li>
            <li><b>C</b> – kraujotaka: patikrinti turnikėtą, kiti kraujavimai, šokas.</li>
            <li><b>H</b> – hipotermija / galva: antklodė, nuo žemės, stebėti.</li>
          </ol>
          <small>Ugnies zonoje – tik turnikėtas ir į priedangą. Pervertinti kas 10–15 min.</small>
        </Collapse>
        <div style="height:8px" />
        <Collapse title="Evakuacijos grandinė">
          <p style="margin:0">Karys sau → karys kariui → būrio PAR (būrio CCP) → kuopos CCP → BN CCP. MEDEVAC pranešimą perduoda BVP arba BV kuopos vadui.</p>
        </Collapse>
      </main>
      {open && <CasSheet c={open} pkg={pkg} onClose={() => setOpen(null)} />}
    </>
  );
}

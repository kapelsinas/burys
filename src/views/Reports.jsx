import { useEffect, useState } from 'preact/hooks';
import { useStore, updateLocal, getState } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Select, Seg, Icon, Stepper, Collapse, toast } from '../components/ui.jsx';
import { members, currentPassword, personnelSummary } from '../lib/pkg.js';
import { toMGRS, toDTG, toDDHHMM, gridBearing, mils4, distance, shiftFrom } from '../lib/geo.js';
import { CoordField, MapPicker, parseIn } from '../components/MapPicker.jsx';
import { NatoSheet } from '../components/Nato.jsx';
import { spellLine } from '../lib/nato.js';
import { ceColor } from '../lib/templates.js';
import { canCp, logEntry } from '../lib/cp.js';
import { shareText, copyText } from '../lib/sync.js';

export const REPORTS = {
  salute: { label: 'SALUTE', sub: 'Priešo pastebėjimas' },
  sitrep: { label: 'SITRAP / SITREP', sub: 'Situacijos raportas' },
  medevac: { label: 'MEDEVAC', sub: '9 eilučių pranešimas' },
  logreq: { label: 'LOGREQ', sub: 'Logistinės pagalbos raportas' },
  ugnis: { label: 'Ugnies iškvietimas', sub: 'Artilerija / minosvaidžiai' }
};

const COLORS = ['ŽALIA', 'GELTONA', 'RAUDONA', 'JUODA'];
const READY = ['1 – Nedelsiant', '2 – 5 min.', '3 – 15 min.', '4 – 30 min.', '5 – 1 val.', '6 – 2 val.', '7 – 6 val.'];

// Bendra būsena kiekvienam raportui, išsaugoma telefone
function useDraft(type, init) {
  const s = useStore();
  const d = { ...init(), ...(s.local.drafts?.[type] || {}) };
  const set = (patch) => updateLocal((l) => ({ ...l, drafts: { ...l.drafts, [type]: { ...d, ...patch } } }));
  const reset = () => updateLocal((l) => ({ ...l, drafts: { ...l.drafts, [type]: undefined } }));
  return [d, set, reset];
}

// Balsu: kreipinys → atsakymas → tekstas po 3 eilutes su „Pertrauka“ → „Klausau“ → gavėjas: „Supratau, baigiau“. Kodai – NATO abėcėle.
function voiceOf(text, to, from, name) {
  const body = text.split('\n').slice(1).filter((l) => l.trim());
  const chunks = [];
  for (let i = 0; i < body.length; i += 3) chunks.push(body.slice(i, i + 3));
  const T = to || '…';
  const F = from || '…';
  return [
    `Tu: „${T}, aš ${F}, turiu ${name}, klausau.“`,
    `${T}: „${F}, aš ${T}, klausau.“`,
    ...chunks.map((c, i) => `Tu: „${c.map(spellLine).join('. ')}. ${i === chunks.length - 1 ? 'Klausau.' : 'Pertrauka.'}“`),
    `${T}: „Aš ${T}, supratau, baigiau.“`
  ].join('\n');
}

function Output({ text, onReset, to, from, name, voice, voiceSub }) {
  const [nato, setNato] = useState(false);
  const v = voice || (name ? voiceOf(text, to, from, name) : '');
  return (
    <div class="stack" style="margin-top:14px">
      <div class="row between section-title" style="margin:0">
        <span>Paruoštas tekstas</span>
        <button class="btn-sm btn-ghost" style="text-transform:none;letter-spacing:0" onClick={() => setNato(true)}>
          <Icon name="radio" size={14} /> Kaip tarti (NATO)
        </button>
      </div>
      {nato && <NatoSheet text={text} onClose={() => setNato(false)} />}
      <div class="output">{text}</div>
      <div class="btn-row">
        <button class="btn-primary" onClick={async () => (await shareText(text)) === 'copied' && toast('Nukopijuota – įklijuok į Signal')}>
          <Icon name="share" /> Siųsti
        </button>
        <button onClick={async () => (await copyText(text), toast('Nukopijuota'))}>
          <Icon name="copy" /> Kopijuoti
        </button>
        {canCp() && (
          <button class="btn-ghost" onClick={() => (logEntry(`${name || 'Raportas'}: ${text.split('\n').slice(1).filter((l) => l.trim()).slice(0, 2).join(' / ').slice(0, 160)}`), toast('Įrašyta į vadavietės žurnalą'))}>
            <Icon name="flag" /> Į žurnalą
          </button>
        )}
        {onReset && (
          <button class="btn-ghost" onClick={() => confirm('Išvalyti formą?') && onReset()}>
            Išvalyti
          </button>
        )}
      </div>
      {v && (
        <Collapse title="Kaip perduoti balsu" sub={voiceSub || 'Kam – aš (šaukinys) – tekstas – „Klausau“'}>
          <div class="output">{v}</div>
          <small style="display:block;margin-top:6px">„Klausau“ – lauki atsakymo. „Baigiau“ – pokalbis baigtas. Kartu jų nesakyk. Daugiau – Žodynas → Radijo procedūra.</small>
        </Collapse>
      )}
    </div>
  );
}

function Header({ d, set }) {
  return (
    <div class="grid2">
      <Field label="Gavėjas (šaukinys)" value={d.to} onInput={(v) => set({ to: v })} mono />
      <Field label="Siuntėjas (šaukinys)" value={d.from} onInput={(v) => set({ from: v })} mono />
    </div>
  );
}

const hdr = (d, title) => `${d.to || '…'}, aš ${d.from || '…'}. ${title}. ${toDTG(new Date())}`;

function useDefaults(me) {
  const s = getState();
  const isSquad = me && !['BV', 'BVP', 'RYS', 'PAR'].includes(me.role);
  const bv = members(s.pkg).find((m) => m.role === 'BV');
  // PAR ir BVP raportus ruošia, o kuopai perduoda BV vardu
  const from = ['PAR', 'BVP', 'RYS'].includes(me?.role) ? bv?.callsign || me?.callsign || '' : me?.callsign || '';
  return { to: isSquad ? bv?.callsign || 'A1' : 'KV', from };
}

// ---------------- SALUTE ----------------
function Salute({ me }) {
  const def = useDefaults(me);
  const [d, set, reset] = useDraft('salute', () => ({ ...def, S: '', A: '', L: '', U: '', T: toDDHHMM(), E: '', intent: '' }));
  const rows = [
    ['S', 'SIERA', 'Dydis (personalas, technika)', 'du PMZ-4 ir apie 30 pėstininkų'],
    ['A', 'ALFA', 'Veiksmai', 'tiesia minų lauką, vykdo apsaugą'],
    ['L', 'LIMA', 'Vieta (koordinatės)', ''],
    ['U', 'UNIFORM', 'Vienetas (antsiuvai, ženklai, numeriai)', 'inžinerinio bataliono ženklas'],
    ['T', 'TANGO', 'Pastebėjimo laikas (DDHHMM)', ''],
    ['E', 'EKO', 'Įranga (ginkluotė, ekipuotė)', 'AKM-74']
  ];
  const text = [hdr(d, 'SALUTE'), ...rows.map(([k, w]) => `${w} – ${d[k] || '…'}`), d.intent ? `Ketinimas / siūlymas: ${d.intent}` : ''].filter(Boolean).join('\n');
  return (
    <div class="stack">
      <Header d={d} set={set} />
      {rows.map(([k, w, l, ph]) =>
        k === 'L' ? (
          <CoordField label={`${k} – ${l}`} value={d.L} onInput={(v) => set({ L: v })} hint="Priešo vieta, ne tavo – taisyk, jei reikia" />
        ) : (
          <div class="stack tight">
            <Field label={`${k} (${w}) – ${l}`} value={d[k]} onInput={(v) => set({ [k]: v })} placeholder={ph} />
            {k === 'T' && (
              <button class="btn-sm" style="align-self:flex-start" onClick={() => set({ T: toDDHHMM() })}>
                Dabar
              </button>
            )}
          </div>
        )
      )}
      <Field label="Vado ketinimas, vertinimas, siūlymas" multiline rows={2} value={d.intent} onInput={(v) => set({ intent: v })} placeholder="Siūlome ant taikinio iškviesti netiesioginę ugnį" />
      <Output text={text} onReset={reset} to={d.to} from={d.from} name={'SALUTE'} />
    </div>
  );
}

// ---------------- SITREP ----------------
function Sitrep({ me }) {
  const s = useStore();
  const def = useDefaults(me);
  const { total, ok, pct } = personnelSummary(s.pkg);
  const all = { length: total };
  const [d, set, reset] = useDraft('sitrep', () => ({ ...def, no: '1', prio: '', A: '', B: '', C: 'ŽALIA', D: '', E1: '', E2: '', F1: ceColor(pct), F2: 'ŽALIA', F3: 'ŽALIA', F4: 'ŽALIA', G: '1', H: '' }));
  const colorSel = (k, label) => <Select label={label} value={d[k]} onChange={(v) => set({ [k]: v })} options={COLORS.map((c) => ({ value: c, label: c }))} />;
  const text = [
    `${hdr(d, 'SITRAP')} Nr. ${d.no}${d.prio ? ', ' + d.prio : ''}`,
    `A – ${d.A || '…'}`,
    `B – ${d.B || '…'}`,
    `C – ${d.C}`,
    `D – ${d.D || '…'}`,
    `E – 1: ${d.E1 || '…'}; 2: ${d.E2 || '…'}`,
    `F – 1: ${d.F1}; 2: ${d.F2}; 3: ${d.F3}; 4: ${d.F4}`,
    `G – ${d.G}`,
    `H – ${d.H || '–'}`
  ].join('\n');
  return (
    <div class="stack">
      <Header d={d} set={set} />
      <div class="grid2">
        <Field label="Raporto Nr." value={d.no} onInput={(v) => set({ no: v })} />
        <Field label="Pirmumo kategorija" value={d.prio} onInput={(v) => set({ prio: v })} />
      </div>
      <Field label="A – Vieneto veiksmai (iki 100 simb.)" multiline rows={2} maxLength={100} value={d.A} onInput={(v) => set({ A: v })} />
      <Field label="B – Priešo veiksmai / ketinimai (iki 100 simb.)" multiline rows={2} maxLength={100} value={d.B} onInput={(v) => set({ B: v })} />
      {colorSel('C', 'C – Ryšių įrangos būklė')}
      <CoordField label="D – Padalinio vieta" value={d.D} onInput={(v) => set({ D: v })} />
      <div class="grid2">
        <Field label="E1 – Vado vieta (esama)" value={d.E1} onInput={(v) => set({ E1: v })} mono />
        <Field label="E2 – Planuojama" value={d.E2} onInput={(v) => set({ E2: v })} mono />
      </div>
      <div class="banner">
        Personalas pagal BVP statusus: <b>{ok}/{all.length} ({pct}%) – {ceColor(pct)}</b>{' '}
        <button class="btn-sm" onClick={() => set({ F1: ceColor(pct) })}>
          Įrašyti į F1
        </button>
      </div>
      <div class="grid2">
        {colorSel('F1', 'F1 – Personalas')}
        {colorSel('F2', 'F2 – Ginkluotė')}
        {colorSel('F3', 'F3 – Amunicija')}
        {colorSel('F4', 'F4 – Transportas')}
      </div>
      <Select label="G – Parengties laikas" value={d.G} onChange={(v) => set({ G: v })} options={READY.map((r) => ({ value: r[0], label: r }))} />
      <Field label="H – Pastabos (iki 200 simb.)" multiline rows={3} maxLength={200} value={d.H} onInput={(v) => set({ H: v })} />
      <small>ŽALIA ≥ 80 % · GELTONA 60–79 % · RAUDONA 40–59 % · JUODA ≤ 39 %</small>
      <Output text={text} onReset={reset} to={d.to} from={d.from} name={'SITRAP'} />
    </div>
  );
}

// ---------------- MEDEVAC ----------------
const L3 = [
  ['A', 'neatidėliotini (iki 2 val.)'],
  ['B', 'neatidėliotini – chirurginiai'],
  ['C', 'skubūs (iki 4 val.)'],
  ['D', 'įprastinės evakuacijos (iki 24 val.)'],
  ['E', 'evakuojami pagal galimybes']
];
const L4 = [['A', 'nereikalinga'], ['B', 'keltuvai'], ['C', 'neštuvai'], ['D', 'dirbtinis plaučių ventiliavimas']];
const L6 = [['N', 'rajone priešo nėra'], ['G', 'priešas gali būti rajone'], ['P', 'priešas rajone'], ['X', 'priešas rajone, reikia ginkluotos palydos']];
const L7 = [['A', 'spalvotas ženklas'], ['B', 'pirotechnika'], ['C', 'dūmų signalai'], ['D', 'sutiks žmogus'], ['E', 'kitais būdais'], ['F', 'automobilio šviesomis'], ['H', 'nėra']];
const L8 = [['A', 'LT karys'], ['B', 'LT civilis'], ['C', 'ne LT karys'], ['D', 'ne LT civilis'], ['E', 'priešo karys (belaisvis)']];
const L9 = [['A', 'atominis'], ['B', 'biologinis'], ['C', 'cheminis'], ['D', 'nėra']];
const PHON = { A: 'ALFA', B: 'BRAVO', C: 'ČARLI', D: 'DELTA', E: 'EKO', F: 'FOKSTROT', G: 'GOLF', H: 'HOTEL', N: 'NOVEMBER', P: 'PAPA', X: 'IKS-REI' };
const NUM = ['nulis', 'vienas', 'du', 'trys', 'keturi', 'penki', 'šeši', 'septyni', 'aštuoni', 'devyni'];
const sayNum = (n) => String(n).split('').map((c) => NUM[+c] ?? c).join(' ');

export function medevacDraftFrom(casualties) {
  const l3 = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  const l5 = { N: 0, A: 0 };
  const l8 = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  for (const c of casualties) {
    l3[c.prio || 'C']++;
    l5[c.litter ? 'N' : 'A']++;
    l8[c.nat || 'A']++;
  }
  return { l3, l5, l8, l4: casualties.some((c) => c.litter) ? ['C'] : ['A'] };
}

function Medevac({ me }) {
  const s = useStore();
  const c = s.pkg.sections.comms.data;
  const pw = currentPassword(c);
  const ccp = (s.pkg.sections.map.data.features || []).find((f) => f.kind === 'CCP');
  const def = useDefaults(me);
  const [d, set, reset] = useDraft('medevac', () => ({
    ...def,
    l1: ccp ? `${toMGRS(ccp.coords[0][0], ccp.coords[0][1])} (${ccp.name})` : '',
    l2: [c.nets.find((n) => /būr/i.test(n.name))?.primary, def.from, pw?.challenge].filter(Boolean).join(', '),
    l3: { A: 0, B: 0, C: 0, D: 0, E: 0 },
    l4: ['A'],
    l5: { N: 0, A: 0 },
    l6: 'N',
    l7: 'D',
    l8: { A: 0, B: 0, C: 0, D: 0, E: 0 },
    l9: 'D'
  }));
  const cnt = (obj) => Object.entries(obj).filter(([, v]) => v > 0);
  const compact = (obj) => cnt(obj).map(([k, v]) => `${k}${v}`).join(', ') || '–';
  const radio = (obj) => cnt(obj).map(([k, v]) => `${PHON[k]} ${sayNum(v)}`).join(', ') || '–';
  const l4txt = d.l4.join(', ');
  const text = [
    hdr(d, 'MEDEVAC'),
    `1 – ${d.l1 || '…'}`,
    `2 – ${d.l2 || '…'}`,
    `3 – ${compact(d.l3)}`,
    `4 – ${l4txt}`,
    `5 – ${compact(d.l5)}`,
    `6 – ${d.l6}`,
    `7 – ${d.l7}`,
    `8 – ${compact(d.l8)}`,
    `9 – ${d.l9}`
  ].join('\n');
  const voice = `Tu: „${d.to}, aš ${d.from}, turiu MEDEVAC, klausau.“\n${d.to}: „${d.from}, aš ${d.to}, klausau.“\nTu: „Pirma – ${d.l1}. Antra – ${d.l2}. Trečia – ${radio(d.l3)}. Ketvirta – ${d.l4.map((x) => PHON[x]).join(', ')}. Penkta – ${radio(d.l5)}. Pertrauka.“\nTu: „Šešta – ${PHON[d.l6]}. Septinta – ${PHON[d.l7]}. Aštunta – ${radio(d.l8)}. Devinta – ${PHON[d.l9]}. Klausau.“\n${d.to}: „Aš ${d.to}, supratau, baigiau.“`;
  const Counts = ({ line, opts }) => (
    <div class="stack tight">
      {opts.map(([k, l]) => (
        <div class="row between">
          <span>
            <b>{k}</b> – {l}
          </span>
          <Stepper value={d[line][k]} onChange={(v) => set({ [line]: { ...d[line], [k]: v } })} />
        </div>
      ))}
    </div>
  );
  const Pick = ({ line, opts }) => (
    <select value={d[line]} onChange={(e) => set({ [line]: e.currentTarget.value })}>
      {opts.map(([k, l]) => (
        <option value={k}>{`${k} – ${l}`}</option>
      ))}
    </select>
  );
  return (
    <div class="stack">
      <Header d={d} set={set} />
      <CoordField label="1 – Sužeistųjų vieta (koordinatės arba kodinis taškas)" value={d.l1} onInput={(v) => set({ l1: v })} />
      <Field label="2 – Dažnis, šaukinys, slaptažodis surinkimo vietoje" value={d.l2} onInput={(v) => set({ l2: v })} />
      <Card title="3 – Pacientai pagal skubą" class="tight">
        <Counts line="l3" opts={L3} />
      </Card>
      <Card title="4 – Spec. įranga" class="tight">
        <div class="seg">
          {L4.map(([k, l]) => (
            <button
              class={d.l4.includes(k) ? 'on' : ''}
              onClick={() => {
                if (k === 'A') return set({ l4: ['A'] });
                const cur = d.l4.filter((x) => x !== 'A');
                const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
                set({ l4: next.length ? next.sort() : ['A'] });
              }}
            >
              {k} – {l}
            </button>
          ))}
        </div>
      </Card>
      <Card title="5 – Pagal tipą" class="tight">
        <Counts line="l5" opts={[['N', 'gulintys (neštuvuose)'], ['A', 'ambulatoriniai (sėdintys)']]} />
      </Card>
      <label class="field">6 – Surinkimo vietos saugumas<Pick line="l6" opts={L6} /></label>
      <label class="field">7 – Surinkimo punkto žymėjimas<Pick line="l7" opts={L7} /></label>
      <Card title="8 – Tautybė ir statusas" class="tight">
        <Counts line="l8" opts={L8} />
      </Card>
      <label class="field">9 – MNG situacija<Pick line="l9" opts={L9} /></label>
      <Output text={text} onReset={reset} voice={voice} voiceSub="1–5 eilutės, pertrauka, 6–9" />
    </div>
  );
}

// ---------------- LOGREQ ----------------
const LOG = {
  B: ['I klasė', ['Sausas davinys (žmogus/d.)', 'Vanduo (l)']],
  C: ['Ginklai', ['Pistoletai', 'Automatai', 'Kulkosvaidžiai', 'Sunkieji kulkosvaidžiai', 'Carl Gustaf', '60 mm minosvaidžiai', '120 mm minosvaidžiai', '40 mm automatinis granatsvaidis', 'Javelin']],
  D: ['Transportas', ['Visureigis', 'Sunkvežimis 2 t', 'Sunkvežimis 5 t', 'Šarvuotas transporteris', 'Vadovavimo / valdymo sunkv.', 'SISU', 'Greitoji']],
  E: ['Kuras, spec. skysčiai (l)', ['Dyzelis', 'Benzinas', 'Tepalas']],
  F: ['Šaudmenys', ['11,43x23', '9x19', '5,56x45', '7,62x51', '12,7x99', 'Rankinės granatos', 'AT4', 'CG HEAT-751', 'CG HE-441B', 'CG ILLUM-545', 'CG SMOKE-469B', 'Javelin', '40 mm granatos', '60 mm minos HE', '60 mm minos (dūminės)', '60 mm minos (šviečiančiosios)', '120 mm minos HE', '120 mm minos (dūminės)', '120 mm minos (padegamosios)', '120 mm minos (šviečiančiosios)']],
  G: ['ABC atsargos', ['Kostiumas', 'Pirštinės', 'Dujokaukė', 'Batai']]
};

function Logreq({ me }) {
  const def = useDefaults(me);
  const [d, set, reset] = useDraft('logreq', () => ({ ...def, no: '1', prio: 'Skubu', A: '', q: {}, H: '', I1: '', I2: '', J: '' }));
  const q = d.q || {};
  const lines = [];
  for (const [k, [title, items]] of Object.entries(LOG)) {
    const filled = items.map((n, i) => [i + 1, n, q[`${k}${i + 1}`]]).filter(([, , v]) => v > 0);
    if (filled.length) lines.push(`${k} – ${filled.map(([i, n, v]) => `${k}${i} (${n}) – ${v}`).join('; ')}`);
  }
  const text = [`${hdr(d, 'LOGASREQ')} Nr. ${d.no}, ${d.prio}`, `A – ${d.A || '…'}`, ...lines, d.H && `H – ${d.H}`, `I – ${d.I1 || '…'}; ${d.I2 || '…'}`, d.J && `J – ${d.J}`].filter(Boolean).join('\n');
  return (
    <div class="stack">
      <Header d={d} set={set} />
      <div class="grid2">
        <Field label="Pranešimo Nr." value={d.no} onInput={(v) => set({ no: v })} />
        <Field label="Skubumas" value={d.prio} onInput={(v) => set({ prio: v })} />
      </div>
      <Field label="A – Padalinys" value={d.A} onInput={(v) => set({ A: v })} />
      {Object.entries(LOG).map(([k, [title, items]]) => (
        <Collapse title={`${k} – ${title}`} sub={items.filter((_, i) => q[`${k}${i + 1}`] > 0).length ? 'Užpildyta' : ''}>
          <div class="stack tight">
            {items.map((n, i) => (
              <div class="row between">
                <span>
                  <b>{k}{i + 1}</b> {n}
                </span>
                <Stepper value={q[`${k}${i + 1}`] || 0} onChange={(v) => set({ q: { ...q, [`${k}${i + 1}`]: v } })} />
              </div>
            ))}
          </div>
        </Collapse>
      ))}
      <Field label="H – Papildomos atsargos" multiline rows={2} value={d.H} onInput={(v) => set({ H: v })} />
      <Field label="I – Vėliausias pristatymo laikas (DTG)" value={d.I1} onInput={(v) => set({ I1: v })} mono placeholder={toDTG(new Date(Date.now() + 2 * 3600e3))} />
      <Field label="I – Pristatymo metodas (kas pristatys, kas priims)" value={d.I2} onInput={(v) => set({ I2: v })} />
      <Field label="J – Pasekmės, jei nebus pristatyta laiku" multiline rows={2} value={d.J} onInput={(v) => set({ J: v })} />
      <Output text={text} onReset={reset} to={d.to} from={d.from} name={'LOGASREQ'} />
    </div>
  );
}

// ---------------- Ugnies iškvietimas ----------------
function Ugnis({ me }) {
  const s = useStore();
  const pkg = s.pkg;
  const [d, set, reset] = useDraft('ugnis', () => ({ fdc: '', obs: me?.callsign || '', oloc: '', mission: 'AF', method: 'GRID', target: '', grid: '', dir: '', dist: '', ud: '', kp: '', kpLoc: '', lr: '', ap: '', tgt: '', desc: '', moe: '', moc: 'WR', mof: '' }));
  const [pick, setPick] = useState(false);
  const obs = parseIn(pkg, d.oloc);
  const knownPts = (pkg.sections.map.data.features || []).filter((f) => (f.type || 'point') === 'point' && f.coords?.length === 1);
  const tg = d.tgt && parseIn(pkg, d.tgt);
  const calcNote = d.method !== 'GRID' && tg && obs ? `Taikinys ${d.tgt} · ${Math.round(distance(obs, tg))} m nuo stebėtojo` : '';
  const loc = d.method === 'GRID' ? `Grid ${d.grid || '…'}` : d.method === 'POLAR' ? `Direction ${d.dir || '…'}, distance ${d.dist || '…'}${d.ud ? ', ' + d.ud : ''}` : `${d.kp || '…'}: direction ${d.dir || '…'}${d.lr ? ', ' + d.lr : ''}${d.ap ? ', ' + d.ap : ''}${d.ud ? ', ' + d.ud : ''}`;
  const text = [
    `1) ${d.fdc || 'UVC'}, aš ${d.obs || '…'}, ${d.mission}${d.method !== 'GRID' ? ', ' + d.method : ''}${d.target ? ', ' + d.target : ''}, over.`,
    `2) ${loc}, over.`,
    `3) ${d.desc || '…'}${d.moe ? ', ' + d.moe : ''}${d.moc ? ', ' + d.moc : ''}${d.mof ? ', ' + d.mof : ''}, over.`
  ].join('\n');
  return (
    <div class="stack">
      <div class="grid2">
        <Field label="UVC (FDC) šaukinys" value={d.fdc} onInput={(v) => set({ fdc: v })} mono />
        <Field label="Stebėtojo šaukinys" value={d.obs} onInput={(v) => set({ obs: v })} mono />
      </div>
      <div class="field">
        Užduoties tipas
        <Seg value={d.mission} onChange={(v) => set({ mission: v })} options={[{ value: 'AF', label: 'AF – koregavimas' }, { value: 'FFE', label: 'FFE – ugnis naikinti' }]} />
      </div>
      <Field label="Taikinio Nr. (jei yra)" value={d.target} onInput={(v) => set({ target: v })} mono placeholder="AA0101" />
      <CoordField label="Stebėtojo vieta" pickTitle="Stebėtojo vieta" value={d.oloc} onInput={(v) => set({ oloc: v })} hint="Reikalinga POLAR ir SHIFT skaičiavimui ir atstumui iki taikinio" />
      <div class="field">
        Taikinio vieta
        <Seg value={d.method} onChange={(v) => set({ method: v })} options={[{ value: 'GRID', label: 'GRID' }, { value: 'POLAR', label: 'POLAR' }, { value: 'SHIFT', label: 'SHIFT' }]} />
      </div>
      {d.method === 'GRID' && <CoordField label="Taikinio koordinatės" pickTitle="Taikinys" value={d.grid} onInput={(v) => set({ grid: v })} digits={4} withName={false} from={obs} fromLabel="stebėtojo" />}
      {d.method === 'SHIFT' && (
        <div class="stack tight">
          <Select
            label="Žinomas taškas (iš žemėlapio)"
            value={knownPts.find((f) => f.name === d.kp) ? d.kp : ''}
            onChange={(v) => {
              const f = knownPts.find((x) => x.name === v);
              set({ kp: v, kpLoc: f ? toMGRS(f.coords[0][0], f.coords[0][1]) : d.kpLoc });
            }}
            options={[{ value: '', label: knownPts.length ? '– pasirink –' : '– žemėlapyje taškų nėra –' }, ...knownPts.map((f) => ({ value: f.name, label: f.name }))]}
          />
          <Field label="arba įrašyk ranka" value={d.kp} onInput={(v) => set({ kp: v })} mono placeholder="AA0101" />
        </div>
      )}
      {d.method !== 'GRID' && (
        <button class="btn-primary" onClick={() => (obs ? setPick(true) : toast('Pirma nurodyk stebėtojo vietą'))}>
          <Icon name="target" /> Taikinys žemėlapyje – apskaičiuoti
        </button>
      )}
      {calcNote && <small class="mono">{calcNote}</small>}
      {pick && (
        <MapPicker
          title="Taikinys"
          from={obs}
          fromLabel="stebėtojo"
          initial={d.tgt || undefined}
          onClose={() => setPick(false)}
          onPick={(p) => {
            setPick(false);
            const tgt = toMGRS(p.lat, p.lon, 4);
            if (d.method === 'POLAR') {
              set({ dir: mils4(gridBearing(obs, p)), dist: String(Math.round(distance(obs, p) / 10) * 10), tgt });
            } else {
              const k = parseIn(pkg, d.kpLoc);
              if (!k) return toast('Pasirink žinomą tašką iš žemėlapio');
              set({ ...shiftFrom(obs, k, p), tgt });
            }
          }}
        />
      )}
      {d.method !== 'GRID' && (
        <div class="grid2">
          <Field label="Kryptis (tūkst., tinklelio)" value={d.dir} onInput={(v) => set({ dir: v })} mono inputMode="numeric" />
          {d.method === 'POLAR' ? <Field label="Atstumas (m)" value={d.dist} onInput={(v) => set({ dist: v })} mono inputMode="numeric" /> : <Field label="Kairėn / dešinėn (left/right m)" value={d.lr} onInput={(v) => set({ lr: v })} mono />}
          {d.method === 'SHIFT' && <Field label="Toliau / arčiau (add/drop m)" value={d.ap} onInput={(v) => set({ ap: v })} mono />}
          <Field label="Aukščiau / žemiau (U/D m)" value={d.ud} onInput={(v) => set({ ud: v })} mono />
        </div>
      )}
      <Field label="Taikinio apibūdinimas (kas, dydis, ką daro)" multiline rows={2} value={d.desc} onInput={(v) => set({ desc: v })} />
      <Field label="MOE (danger close, HE/SMK/ILL, sviedinių sk.)" value={d.moe} onInput={(v) => set({ moe: v })} />
      <Select label="MOC – kontrolė" value={d.moc} onChange={(v) => set({ moc: v })} options={['WR', 'AMC', 'TOT', 'Request splash', 'Unobserved'].map((x) => ({ value: x, label: x }))} />
      <Field label="MOF (intervalas, nuolatinė ugnis)" value={d.mof} onInput={(v) => set({ mof: v })} />
      <Output text={text} onReset={reset} to={d.fdc || 'UVC'} from={d.obs} name={'ugnies iškvietimas'} />
      <small>Po kiekvieno perdavimo UVC pakartoja. Pabaigoje: „End of mission, (taikinio Nr.), (įvertinimas), over.“</small>
    </div>
  );
}

export function Reports({ me, type }) {
  if (type && REPORTS[type]) {
    const C = { salute: Salute, sitrep: Sitrep, medevac: Medevac, logreq: Logreq, ugnis: Ugnis }[type];
    return (
      <>
        <TopBar title={REPORTS[type].label} sub={REPORTS[type].sub} back="/raportai" />
        <main class="page">
          <C me={me} />
        </main>
      </>
    );
  }
  return (
    <>
      <TopBar title="Raportai" sub="Užpildai – siunti per Signal arba skaitai per radiją" />
      <main class="page">
        <div class="list">
          {Object.entries(REPORTS).map(([k, r]) => (
            <a href={`#/raportai/${k}`}>
              <Icon name="report" />
              <div class="grow">
                <div style="font-weight:700">{r.label}</div>
                <small>{r.sub}</small>
              </div>
              <span class="chev">
                <Icon name="chev" size={16} />
              </span>
            </a>
          ))}
        </div>
        <p class="muted" style="margin-top:12px;font-size:14px">
          Formos atitinka LK šablonus (SITRAP 7 priedėlis, SALUTE, 9 eilučių MEDEVAC, LOGASREQ 4.4, artilerijos / minosvaidžių ugnies iškvietimas). Juodraščiai išsaugomi telefone.
        </p>
      </main>
    </>
  );
}

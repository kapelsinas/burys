import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Icon, Seg, ListEditor, Collapse, Sheet, toast } from '../components/ui.jsx';
import { CoordField } from '../components/MapPicker.jsx';
import { can, editSection, go } from '../lib/hooks.js';
import { squads, teamsOf, taskLabel, members, roleShort } from '../lib/pkg.js';
import { MISSION_TYPES, missionTemplate, TIME_PRESETS, ROLES } from '../lib/templates.js';
import { DRILLS, ROLE_KEYS, defaultGroups, phasesFromDrill, reassignGroup, groupLabel } from '../lib/eigos.js';
import { ORDER, getPath, setPath, sectionFill, taskSentence } from '../lib/order.js';
import { exampleMission, EXAMPLE_TYPES } from '../lib/orderExamples.js';
import { toDTG, toMGRS } from '../lib/geo.js';
import { randomId } from '../lib/crypto.js';
import { shareText } from '../lib/sync.js';
import { T } from '../components/Terms.jsx';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const HQ_KEYS = ['BV', 'BVP', 'RYS', 'PAR'];
const SQUAD_ROLE_KEYS = ROLE_KEYS.filter((k) => !HQ_KEYS.includes(k));
const POINT_KINDS = ['OBJ', 'BVG', 'SP', 'KT', 'RP', 'CCP', 'LOG', 'NU'];

const has = (v) => (v && typeof v === 'object' ? !!(v.f || v.c) : v != null && String(v).trim() !== '');
const taskOf = (m) => m.task || taskSentence(m.task5);

// ---------- duomenys, kurių nereikia rašyti antrą kartą ----------
function squadTaskLists(pkg, m) {
  return squads(pkg).map((u) => {
    const g = groupLabel(m.type, m.groups?.[u.id]);
    const lines = (m.phases || [])
      .map((p, i) => [p, i])
      .filter(([p]) => p.tasks?.[u.id])
      .map(([p, i]) => `${ROMAN[i] || i + 1} f. (${p.name}): ${p.tasks[u.id]}`);
    return { u, g, lines };
  });
}

function mapPoints(pkg) {
  return (pkg.sections.map.data.features || []).filter((f) => f.coords?.length === 1 && POINT_KINDS.includes(f.kind));
}

function commsLines(pkg) {
  const c = pkg.sections.comms.data;
  const pw = (c.passwords || []).slice(0, 4);
  const calls = [
    ...(c.callsigns || []).map((x) => `${x.who} – ${x.callsign}`),
    ...members(pkg)
      .filter((x) => x.callsign && ['BV', 'BVP', 'RYS', 'PAR', 'SKV'].includes(x.role))
      .map((x) => `${roleShort(x.role)} ${x.name} – ${x.callsign}`)
  ];
  return [
    ['Dažniai', (c.nets || []).filter((n) => n.primary || n.alt).map((n) => `${n.name}: P ${n.primary || '–'}, A ${n.alt || '–'}`).join('; ')],
    ['Šaukiniai', calls.join('; ')],
    ['PACE', `P – ${c.pace.p}; A – ${c.pace.a}; C – ${c.pace.c}; E – ${c.pace.e}`],
    ['Atpažinimas', [c.recognition?.day && `diena – ${c.recognition.day}`, c.recognition?.night && `naktis – ${c.recognition.night}`].filter(Boolean).join('; ')],
    ['Slaptažodžiai', pw.map((p) => `${p.date || ''} ${p.from || ''}–${p.to || ''}: ${p.challenge} / ${p.reply}`).join('; ')],
    ['Greitas slaptažodis', `lyginės d. ${c.running?.even || '–'}; nelyginės d. ${c.running?.odd || '–'}`],
    ['Kodiniai žodžiai', (c.codewords || []).map((w) => `${w.word} – ${w.meaning}`).join('; ')],
    ['Kodiniai taškai', (c.codepoints || []).map((p) => `${p.code}${p.mgrs ? ' ' + p.mgrs : ''}`).join('; ')]
  ].filter(([, v]) => v && v.trim());
}

// ---------- tekstas (Signal / spausdinimui) ----------
export function missionText(pkg) {
  const m = pkg.sections.mission.data;
  const L = [];
  const add = (s = '') => L.push(s);
  add(`BŪRIO VADO KOVINIS ĮSAKYMAS${m.title ? ` „${m.title}“` : ''}${m.orderNo ? ` NR. ${m.orderNo}` : ''}`);
  add([pkg.sections.meta.data.name, m.dtg && `DTG ${m.dtg}`, m.hq && `BVG ${m.hq}`].filter(Boolean).join(' · '));
  const field = (f, indent = '') => {
    const v = getPath(m, f.k);
    if (!has(v)) return;
    if (f.t === 'fc') add(`${indent}${f.l}: ${v.f || '–'}${v.c ? ` → ${v.c}` : ''}`);
    else add(`${indent}${f.l}: ${v}`);
  };
  const special = (it, indent) => {
    if (it.t === 'task5') {
      add(`${indent}${taskOf(m) || '–'}`);
    } else if (it.t === 'keyTasks') {
      (m.intent.keyTasks || []).filter(Boolean).forEach((t, i) => add(`${indent}Pagr. užduotis ${i + 1}: ${t}`));
    } else if (it.t === 'phases') {
      add(`${indent}Operaciją vykdysime ${m.phases.length} fazėmis.`);
      m.phases.forEach((p, i) => {
        add(`${indent}${ROMAN[i] || i + 1} FAZĖ – ${p.name.toUpperCase()} (${p.start || '…'} → ${p.end || '…'})`);
        if (p.enemy) add(`${indent}  Priešas: ${p.enemy}`);
        if (p.recon) add(`${indent}  Žvalgymas: ${p.recon}`);
        if (p.actions) add(`${indent}  Mūsų veiksmai: ${p.actions}`);
        if (p.engineer) add(`${indent}  Inžinerinė parama: ${p.engineer}`);
        if (p.fires) add(`${indent}  Parama ugnimi: ${p.fires}`);
        if (p.myLocation) add(`${indent}  BV vieta: ${p.myLocation}`);
      });
    } else if (it.t === 'squadTasks') {
      squadTaskLists(pkg, m).forEach(({ u, g, lines }) => {
        if (!lines.length) return;
        add(`${indent}${u.name}${g ? ` (${g})` : ''}:`);
        lines.forEach((l) => add(`${indent}  – ${l}`));
      });
    } else if (it.t === 'times') {
      const ts = (m.times || []).filter((t) => t.time).sort((a, b) => a.time.localeCompare(b.time));
      if (ts.length) add(`${indent}Laikai: ${ts.map((t) => `${toDTG(new Date(t.time)).slice(0, 8)} ${t.nvk ? 'NVK ' : ''}${t.label}`).join('; ')}`);
    } else if (it.t === 'points') {
      const pts = mapPoints(pkg);
      if (pts.length) add(`${indent}Koordinaciniai taškai: ${pts.map((f) => `${f.name} ${toMGRS(f.coords[0][0], f.coords[0][1], 4)}`).join('; ')}`);
      if (m.coord.points) add(`${indent}${m.coord.points}`);
    } else if (it.t === 'actionsOn') {
      (m.coord.actionsOn || []).forEach((a) => add(`${indent}Veiksmai jei ${a.situation}: ${a.action}`));
    } else if (it.t === 'comms') {
      commsLines(pkg).forEach(([k, v]) => add(`${indent}${k}: ${v}`));
    }
  };
  const walk = (items, indent) =>
    items.forEach((it) => {
      if (it.sub) {
        add(`${indent}${it.sub} ${it.title}`);
        walk(it.items, indent + '  ');
      } else if (it.k) field(it, indent);
      else special(it, indent);
    });
  ORDER.filter((s) => s.id !== 'antraste').forEach((sec) => {
    add();
    add(`${sec.num ? sec.num + ' ' : ''}${sec.title.toUpperCase()}`);
    walk(sec.items, '');
  });
  return L.filter((x, i) => !(x === '' && L[i - 1] === '')).join('\n');
}

// ---------- peržiūra ----------
function Help({ f }) {
  const [open, setOpen] = useState(false);
  if (!f.help && !f.ex) return null;
  return (
    <>
      <button type="button" class="q" aria-label={`Kas yra: ${f.l}`} onClick={() => setOpen(!open)}>
        ?
      </button>
      {open && (
        <div class="qhelp">
          {f.help && <div>{f.help}</div>}
          {f.ex && <div class="muted">Pvz.: {Array.isArray(f.ex) ? f.ex.filter(Boolean).join(' → ') : f.ex}</div>}
        </div>
      )}
    </>
  );
}

function ViewItems({ items, m, pkg }) {
  return items.map((it) => {
    if (it.sub)
      return (
        <div class="ord-sub">
          <div class="ord-subh">
            {it.sub} {it.title}
          </div>
          <ViewItems items={it.items} m={m} pkg={pkg} />
        </div>
      );
    if (it.k) {
      const v = getPath(m, it.k);
      if (!has(v)) return null;
      return (
        <div class="ord-f">
          <div class="ord-l">{it.l}</div>
          {it.t === 'fc' ? (
            <div>
              {v.f}
              {v.c && <div class="ord-c">→ {v.c}</div>}
            </div>
          ) : (
            <div class="pre"><T text={v} /></div>
          )}
        </div>
      );
    }
    if (it.t === 'task5') return <p class="ord-task">{taskOf(m) || <span class="muted">Dar neįrašytas.</span>}</p>;
    if (it.t === 'keyTasks')
      return (m.intent.keyTasks || []).some(Boolean) ? (
        <div class="ord-f">
          <div class="ord-l">Pagrindinės užduotys</div>
          <ol style="margin:0;padding-left:20px">
            {m.intent.keyTasks.filter(Boolean).map((t) => (
              <li>{t}</li>
            ))}
          </ol>
        </div>
      ) : null;
    if (it.t === 'phases')
      return (
        <div>
          <a href="#/eiga/misija" class="btn btn-sm" style="margin-bottom:8px">
            Eiga pagal roles <Icon name="chev" size={14} />
          </a>
          {m.phases.map((p, i) => (
            <div class="phase">
              <h3>
                {ROMAN[i] || i + 1} FAZĖ. {p.name}
              </h3>
              <div class="when">
                {p.start || '…'} → {p.end || '…'}
              </div>
              {[
                ['Priešas', p.enemy],
                ['Žvalgymas', p.recon],
                ['Mūsų veiksmai', p.actions],
                ['Inžinerinė parama', p.engineer],
                ['Parama ugnimi', p.fires],
                ['BV vieta', p.myLocation]
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div class="ord-f">
                    <div class="ord-l">{k}</div>
                    <div class="pre"><T text={v} /></div>
                  </div>
                ))}
            </div>
          ))}
        </div>
      );
    if (it.t === 'squadTasks')
      return squadTaskLists(pkg, m)
        .filter((x) => x.lines.length)
        .map(({ u, g, lines }) => (
          <div class="ord-f">
            <div class="ord-l">
              {u.name}
              {g ? ` – ${g}` : ''}
            </div>
            <ul style="margin:0;padding-left:18px">
              {lines.map((l) => (
                <li>{l}</li>
              ))}
            </ul>
          </div>
        ));
    if (it.t === 'times') {
      const ts = (m.times || []).filter((t) => t.time).sort((a, b) => a.time.localeCompare(b.time));
      return ts.length ? (
        <div class="ord-f">
          <div class="ord-l">Laikai</div>
          <div class="timeline">
            {ts.map((t) => (
              <div class="t">
                <span class="mono">{toDTG(new Date(t.time)).slice(0, 8)}</span>
                <span>
                  {t.label}
                  {t.nvk ? ' (NVK)' : ''}
                </span>
                <span />
              </div>
            ))}
          </div>
        </div>
      ) : null;
    }
    if (it.t === 'points') {
      const pts = mapPoints(pkg);
      return pts.length || m.coord.points ? (
        <div class="ord-f">
          <div class="ord-l">Koordinaciniai taškai</div>
          {pts.map((f) => (
            <div class="row between">
              <b>{f.name}</b>
              <span class="mono">{toMGRS(f.coords[0][0], f.coords[0][1], 4)}</span>
            </div>
          ))}
          {m.coord.points && <div class="pre">{m.coord.points}</div>}
        </div>
      ) : null;
    }
    if (it.t === 'actionsOn')
      return m.coord.actionsOn?.length ? (
        <div class="ord-f">
          <div class="ord-l">Veiksmai jei…</div>
          {m.coord.actionsOn.map((a) => (
            <div class="task">
              <div class="who">{a.situation}</div>
              <div class="pre">{a.action}</div>
            </div>
          ))}
        </div>
      ) : null;
    if (it.t === 'comms')
      return (
        <div>
          {commsLines(pkg).map(([k, v]) => (
            <div class="ord-f">
              <div class="ord-l">{k}</div>
              <div>{v}</div>
            </div>
          ))}
          <a href="#/rysiai" class="btn btn-sm">
            Ryšiai <Icon name="chev" size={14} />
          </a>
        </div>
      );
    return null;
  });
}

export function MissionView() {
  const s = useStore();
  const pkg = s.pkg;
  const m = pkg.sections.mission.data;
  const editable = can('mission', s);
  const sections = ORDER.filter((sec) => sec.id !== 'antraste');
  return (
    <>
      <TopBar
        title={m.title ? `„${m.title}“` : 'Įsakymas'}
        sub={[MISSION_TYPES[m.type]?.label, m.orderNo && `Nr. ${m.orderNo}`, m.dtg].filter(Boolean).join(' · ')}
        back="/eiga"
        right={
          editable && (
            <a class="btn btn-sm btn-primary" href="#/misija/redaguoti">
              <Icon name="edit" size={16} /> Redaguoti
            </a>
          )
        }
      />
      <main class="page stack">
        <div class="card accent">
          <div class="kicker">2. Uždavinys</div>
          <p class="ord-task" style="margin:4px 0 0">{taskOf(m) || <span class="muted">Dar neįrašytas.</span>}</p>
        </div>
        {sections.map((sec) => {
          const fill = sectionFill(m, sec);
          const empty = fill && fill[0] === 0 && !['uzdavinys', 'vykdymas', 'vadovavimas'].includes(sec.id);
          if (empty) return null;
          return (
            <Collapse title={`${sec.num ? sec.num + ' ' : ''}${sec.title}`} open={['situacija', 'vykdymas'].includes(sec.id)}>
              <div class="stack tight">
                <ViewItems items={sec.items} m={m} pkg={pkg} />
              </div>
            </Collapse>
          );
        })}
        <button
          onClick={async () => {
            const r = await shareText(missionText(pkg), 'Įsakymas');
            if (r === 'copied') toast('Nukopijuota');
          }}
        >
          <Icon name="share" /> Siųsti tekstu
        </button>
      </main>
    </>
  );
}

// ---------- redagavimas ----------
function OField({ f, m, set }) {
  const v = getPath(m, f.k);
  if (f.t === 'fc') {
    const val = v || { f: '', c: '' };
    return (
      <div class="ofield">
        <div class="ofield-h">
          <span>{f.l}</span>
          <Help f={f} />
        </div>
        <div class="fc">
          <textarea rows={2} aria-label={`${f.l} – faktas`} placeholder={f.ex?.[0] ? `Faktas: ${f.ex[0]}` : 'Faktas'} value={val.f || ''} onInput={(e) => set((d) => setPath(d, f.k, { ...val, f: e.currentTarget.value }))} />
          <textarea rows={2} aria-label={`${f.l} – išvada`} placeholder={f.ex?.[1] ? `Išvada: ${f.ex[1]}` : 'Išvada'} value={val.c || ''} onInput={(e) => set((d) => setPath(d, f.k, { ...val, c: e.currentTarget.value }))} />
        </div>
      </div>
    );
  }
  if (f.coord)
    return (
      <div class="ofield">
        <CoordField label={f.l} value={v || ''} digits={4} onInput={(x) => set((d) => setPath(d, f.k, x))} />
      </div>
    );
  const props = { value: v || '', placeholder: f.ex || '', 'aria-label': f.l, onInput: (e) => set((d) => setPath(d, f.k, e.currentTarget.value)) };
  return (
    <div class="ofield">
      <div class="ofield-h">
        <span>{f.l}</span>
        <Help f={f} />
        {f.dtg && (
          <button type="button" class="btn-sm btn-ghost" onClick={() => set((d) => setPath(d, f.k, toDTG(new Date())))}>
            Dabar
          </button>
        )}
      </div>
      {f.t === 'ml' ? <textarea rows={f.rows || 2} {...props} /> : <input class={f.dtg ? 'mono' : ''} {...props} />}
    </div>
  );
}

function PhasesEditor({ m, pkg, set }) {
  const sq = squads(pkg);
  const drill = DRILLS[m.type];
  return (
    <div class="stack">
      {drill && (
        <div class="card tight">
          <div class="kicker" style="margin-bottom:6px">Skyrių grupės – {drill.label}</div>
          <div class="stack tight">
            {sq.map((u) => (
              <label class="row">
                <span class="grow" style="font-weight:700">{u.name}</span>
                <select style="width:auto;min-width:170px" value={m.groups?.[u.id] || ''} onChange={(e) => set((d) => reassignGroup(d, u.id, e.currentTarget.value))}>
                  <option value="">–</option>
                  {Object.entries(drill.groups).map(([g, l]) => (
                    <option value={g}>{l}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <button
            class="btn-sm btn-ghost"
            style="margin-top:6px"
            onClick={() =>
              confirm('Atkurti standartinę eigą? Fazių tekstai bus pakeisti.') &&
              set((d) => {
                d.phases = phasesFromDrill(d.type, d.groups || defaultGroups(d.type, sq.map((u) => u.id)));
                d.now = null;
              })
            }
          >
            Atkurti standartinę eigą
          </button>
        </div>
      )}
      {m.phases.map((p, i) => {
        const pf = (k, l, ml = true, rows = 2) => <Field label={l} multiline={ml} rows={rows} value={p[k] || ''} onInput={(v) => set((d) => (d.phases[i][k] = v))} />;
        return (
          <Collapse title={`${ROMAN[i] || i + 1}. ${p.name || 'Fazė'}`} sub={`${p.start || '…'} → ${p.end || '…'}`}>
            <div class="stack">
              {pf('name', 'Pavadinimas', false)}
              <div class="grid2">
                {pf('start', 'Prasideda', false)}
                {pf('end', 'Baigiasi / signalas', false)}
              </div>
              {pf('enemy', 'Tikėtini priešo veiksmai')}
              {pf('recon', 'Žvalgymo vienetai')}
              {pf('actions', 'Mūsų veiksmai (visi)', true, 4)}
              <div class="kicker">Skyriai ir vadovybė</div>
              {[...sq.map((u) => u.id), ...HQ_KEYS].map((k) => (
                <Field label={taskLabel(pkg, k, m)} multiline rows={2} value={p.tasks?.[k] || ''} onInput={(v) => set((d) => ((d.phases[i].tasks ||= {})[k] = v))} />
              ))}
              <details>
                <summary class="muted" style="cursor:pointer;padding:6px 0">Rolės skyriuose (SV, VŠ, K, G, šauliai…)</summary>
                <div class="stack" style="margin-top:8px">
                  {SQUAD_ROLE_KEYS.map((k) => (
                    <Field label={ROLES[k].label} multiline rows={2} value={p.tasks?.[k] || ''} onInput={(v) => set((d) => ((d.phases[i].tasks ||= {})[k] = v))} />
                  ))}
                </div>
              </details>
              <details>
                <summary class="muted" style="cursor:pointer;padding:6px 0">Grandys (nebūtina)</summary>
                <div class="stack" style="margin-top:8px">
                  {sq.flatMap((u) => teamsOf(pkg, u.id)).map((t) => (
                    <Field label={t.name} multiline rows={2} value={p.tasks?.[t.id] || ''} onInput={(v) => set((d) => ((d.phases[i].tasks ||= {})[t.id] = v))} />
                  ))}
                </div>
              </details>
              {pf('engineer', 'Inžinerinė parama', false)}
              {pf('fires', 'Parama ugnimi')}
              {pf('myLocation', 'BV vieta fazės metu', false)}
              <div class="btn-row">
                <button class="btn-sm" disabled={i === 0} onClick={() => set((d) => d.phases.splice(i - 1, 0, d.phases.splice(i, 1)[0]))}>
                  ↑ Aukštyn
                </button>
                <button class="btn-sm btn-danger" onClick={() => confirm('Pašalinti fazę?') && set((d) => d.phases.splice(i, 1))}>
                  Pašalinti
                </button>
              </div>
            </div>
          </Collapse>
        );
      })}
      <button class="btn-sm" onClick={() => set((d) => d.phases.push({ id: randomId(4), name: 'Nauja fazė', start: '', end: '', enemy: '', recon: '', actions: '', tasks: {}, fires: '', engineer: '', myLocation: '' }))}>
        <Icon name="plus" size={16} /> Fazė
      </button>
    </div>
  );
}

function EditItems({ items, m, pkg, set }) {
  return items.map((it) => {
    if (it.sub)
      return (
        <div class="ord-sub">
          <div class="ord-subh">
            {it.sub} {it.title}
          </div>
          <div class="stack">
            <EditItems items={it.items} m={m} pkg={pkg} set={set} />
          </div>
        </div>
      );
    if (it.k) return <OField f={it} m={m} set={set} />;
    if (it.t === 'task5') {
      const t5 = m.task5 || {};
      const part = (k, l, ex) => (
        <div class="ofield">
          <div class="ofield-h">
            <span>{l}</span>
          </div>
          <input aria-label={l} value={t5[k] || ''} placeholder={ex} onInput={(e) => set((d) => ((d.task5 ||= {})[k] = e.currentTarget.value))} />
        </div>
      );
      return (
        <div class="stack">
          {part('who', 'KAS', '1 būrys')}
          {part('what', 'KĄ (veiksmas + efektas)', 'puola ir sunaikina priešą')}
          {part('where', 'KUR', 'objekte ALGIRDAS (K3)')}
          {part('when', 'KADA', 'H val.')}
          {part('why', 'KODĖL (tam, kad…)', 'kuopa galėtų tęsti puolimą')}
          <div class="ofield">
            <div class="ofield-h">
              <span>Uždavinio sakinys</span>
              <button type="button" class="btn-sm btn-ghost" onClick={() => set((d) => (d.task = taskSentence(d.task5)))}>
                Sudėti iš dalių
              </button>
            </div>
            <textarea rows={3} aria-label="Uždavinio sakinys" value={m.task || ''} placeholder={taskSentence(t5) || '1 būrys H val. puola ir sunaikina priešą…'} onInput={(e) => set((d) => (d.task = e.currentTarget.value))} />
          </div>
        </div>
      );
    }
    if (it.t === 'keyTasks')
      return (
        <div class="ofield">
          <div class="ofield-h">
            <span>Pagrindinės užduotys</span>
          </div>
          <div class="stack tight">
            {(m.intent.keyTasks || []).map((t, i) => (
              <input value={t} placeholder={`${i + 1}.`} onInput={(e) => set((d) => (d.intent.keyTasks[i] = e.currentTarget.value))} />
            ))}
            <button class="btn-sm" style="align-self:flex-start" onClick={() => set((d) => d.intent.keyTasks.push(''))}>
              <Icon name="plus" size={14} /> Užduotis
            </button>
          </div>
        </div>
      );
    if (it.t === 'phases') return <PhasesEditor m={m} pkg={pkg} set={set} />;
    if (it.t === 'squadTasks')
      return (
        <div class="banner stack tight">
          <small>Surenkama automatiškai iš fazių.</small>
          <ViewItems items={[{ t: 'squadTasks' }]} m={m} pkg={pkg} />
        </div>
      );
    if (it.t === 'times')
      return (
        <div class="ofield">
          <div class="ofield-h">
            <span>Laikai</span>
          </div>
          <ListEditor
            items={m.times}
            onChange={(items) => set((d) => (d.times = items))}
            addLabel="Laikas"
            newItem={() => ({ id: randomId(4), label: '', time: '', nvk: false })}
            render={(t, patch) => (
              <>
                <Field label="Kas" value={t.label} onInput={(v) => patch({ label: v })} list="time-presets" />
                <div class="row">
                  <input type="datetime-local" value={t.time} onInput={(e) => patch({ time: e.currentTarget.value })} />
                  <label class="row" style="flex:0 0 auto;font-size:14px">
                    <input type="checkbox" checked={t.nvk} onChange={(e) => patch({ nvk: e.currentTarget.checked })} /> NVK
                  </label>
                </div>
                {t.time && <small class="mono">{toDTG(new Date(t.time))}</small>}
              </>
            )}
          />
          <datalist id="time-presets">
            {TIME_PRESETS.map((p) => (
              <option value={p} />
            ))}
          </datalist>
        </div>
      );
    if (it.t === 'points')
      return (
        <div class="ofield">
          <div class="ofield-h">
            <span>Koordinaciniai taškai, ribos</span>
          </div>
          <small>Iš žemėlapio: {mapPoints(pkg).map((f) => f.name).join(', ') || 'taškų dar nėra'}.</small>
          <textarea rows={2} aria-label="Papildomi koordinaciniai taškai" placeholder="Papildomai: ribos, PL, LD…" value={m.coord.points || ''} onInput={(e) => set((d) => (d.coord.points = e.currentTarget.value))} />
        </div>
      );
    if (it.t === 'actionsOn')
      return (
        <div class="ofield">
          <div class="ofield-h">
            <span>Veiksmai jei…</span>
          </div>
          <ListEditor
            items={m.coord.actionsOn}
            onChange={(items) => set((d) => (d.coord.actionsOn = items))}
            addLabel="Situacija"
            newItem={() => ({ situation: '', action: '' })}
            render={(a, patch) => (
              <>
                <Field label="Situacija" value={a.situation} onInput={(v) => patch({ situation: v })} />
                <Field label="Veiksmai" multiline rows={2} value={a.action} onInput={(v) => patch({ action: v })} />
              </>
            )}
          />
        </div>
      );
    if (it.t === 'comms')
      return (
        <div class="banner">
          Dažniai, šaukiniai, PACE, slaptažodžiai ir kodiniai žodžiai imami iš <a href="#/rysiai">Ryšių</a>.
        </div>
      );
    return null;
  });
}

export function MissionEdit() {
  const s = useStore();
  const pkg = s.pkg;
  const m = pkg.sections.mission.data;
  const [exOpen, setExOpen] = useState(false);
  if (!can('mission', s)) {
    go('/misija');
    return null;
  }
  const set = (fn) => editSection('mission', (d) => (fn(d), d));
  const sq = squads(pkg);

  const applyType = (type) => {
    if (type === m.type) return;
    if (!confirm(`Pakeisti tipą į „${MISSION_TYPES[type].label}“? Fazės ir „veiksmai jei“ bus pakeisti standartiniais.`)) return;
    const t = missionTemplate(type);
    set((d) => {
      const g = defaultGroups(type, sq.map((u) => u.id));
      d.id = d.id || t.id;
      d.type = type;
      d.groups = g;
      d.phases = phasesFromDrill(type, g);
      d.now = null;
      d.coord.actionsOn = t.coord.actionsOn;
    });
  };

  const loadExample = (type) => {
    if (!confirm(`Užpildyti visą įsakymą pavyzdžiu „${MISSION_TYPES[type].label}“? Dabartinis turinys bus pakeistas.`)) return;
    const base = missionTemplate(type);
    base.id = m.id || base.id;
    editSection('mission', () => exampleMission(type, base, sq.map((u) => u.id)));
    setExOpen(false);
    toast('Pavyzdys įkeltas – pataisyk pagal savo užduotį');
  };

  return (
    <>
      <TopBar title="Įsakymo rengimas" back="/misija" right={<a class="btn btn-sm btn-primary" href="#/misija">Baigti</a>} />
      <main class="page stack">
        <Card title="Užduoties tipas">
          <Seg value={m.type} options={Object.entries(MISSION_TYPES).map(([value, v]) => ({ value, label: v.label }))} onChange={applyType} />
          <button class="btn-sm btn-ghost" style="margin-top:8px" onClick={() => setExOpen(true)}>
            <Icon name="book" size={16} /> Užpildyti pavyzdžiu
          </button>
        </Card>
        {ORDER.map((sec) => {
          const f = sectionFill(m, sec);
          return (
            <Collapse title={`${sec.num ? sec.num + ' ' : ''}${sec.title}`} sub={f ? `${f[0]} iš ${f[1]}` : ''} open={sec.id === 'uzdavinys'}>
              {sec.note && <small style="display:block;margin-bottom:8px">{sec.note}</small>}
              <div class="stack">
                <EditItems items={sec.items} m={m} pkg={pkg} set={set} />
              </div>
            </Collapse>
          );
        })}
      </main>
      {exOpen && (
        <Sheet title="Pavyzdinis įsakymas" onClose={() => setExOpen(false)}>
          <div class="stack">
            <small>Užpildo visus punktus sugalvotu scenarijumi – matysi, ką ir kaip rašyti. Laikai – nuo dabar.</small>
            {EXAMPLE_TYPES.map((t) => (
              <button onClick={() => loadExample(t)}>{MISSION_TYPES[t].label}</button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}

import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Icon, Seg, ListEditor, Collapse, toast } from '../components/ui.jsx';
import { can, editSection, go } from '../lib/hooks.js';
import { squads, teamsOf, unitById, taskLabel } from '../lib/pkg.js';
import { MISSION_TYPES, missionTemplate, TIME_PRESETS, ROLES } from '../lib/templates.js';
import { DRILLS, ROLE_KEYS, defaultGroups, phasesFromDrill, reassignGroup } from '../lib/eigos.js';
import { toDTG } from '../lib/geo.js';
import { randomId } from '../lib/crypto.js';
import { shareText } from '../lib/sync.js';

const HQ_KEYS = ['BV', 'BVP', 'RYS', 'PAR'];
const SQUAD_ROLE_KEYS = ROLE_KEYS.filter((k) => !HQ_KEYS.includes(k));

function keyLabel(pkg, k) {
  return taskLabel(pkg, k);
}

function Block({ title, children }) {
  return (
    <>
      <div class="section-title">{title}</div>
      <div class="card stack">{children}</div>
    </>
  );
}

function KV({ rows }) {
  const r = rows.filter(([, v]) => v && String(v).trim());
  if (!r.length) return <small>–</small>;
  return (
    <dl class="kv" style="margin:0">
      {r.map(([k, v]) => (
        <>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </>
      ))}
    </dl>
  );
}

export function missionText(pkg) {
  const m = pkg.sections.mission.data;
  const c = pkg.sections.comms.data;
  const L = [];
  const add = (s = '') => L.push(s);
  add(`${pkg.sections.meta.data.name.toUpperCase()} – ${MISSION_TYPES[m.type]?.label.toUpperCase()} ${m.title ? '„' + m.title + '“' : ''}`);
  if (m.dtg) add(`DTG: ${m.dtg}`);
  add();
  add('2. UŽDAVINYS');
  add(m.task || '–');
  add();
  add('3. VYKDYMAS');
  add(`Tikslas: ${m.intent.purpose || '–'}`);
  m.intent.keyTasks.filter(Boolean).forEach((t, i) => add(`${i + 1}. ${t}`));
  add(`GR: OWN – ${m.intent.endState.own || '–'}; ENY – ${m.intent.endState.eny || '–'}; Vietovė – ${m.intent.endState.terrain || '–'}; Civiliai – ${m.intent.endState.civ || '–'}`);
  m.phases.forEach((p, i) => {
    add();
    add(`${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i] || i + 1} FAZĖ – ${p.name.toUpperCase()} (${p.start || '…'} → ${p.end || '…'})`);
    if (p.actions) add(p.actions);
    Object.entries(p.tasks || {}).forEach(([k, v]) => v && add(`– ${keyLabel(pkg, k)}: ${v}`));
  });
  const times = (m.times || []).filter((t) => t.time).sort((a, b) => a.time.localeCompare(b.time));
  if (times.length) {
    add();
    add('LAIKAI');
    times.forEach((t) => add(`${toDTG(new Date(t.time))} – ${t.nvk ? 'NVK ' : ''}${t.label}`));
  }
  if (m.coord.actionsOn.length) {
    add();
    add('VEIKSMAI JEI');
    m.coord.actionsOn.forEach((a) => add(`– ${a.situation}: ${a.action}`));
  }
  add();
  add(`PACE: P – ${c.pace.p}; A – ${c.pace.a}; C – ${c.pace.c}; E – ${c.pace.e}`);
  if (m.summary) {
    add();
    add('APIBENDRINIMAS');
    add(m.summary);
  }
  return L.join('\n');
}

export function MissionView() {
  const s = useStore();
  const pkg = s.pkg;
  const m = pkg.sections.mission.data;
  const editable = can('mission', s);

  return (
    <>
      <TopBar
        title={m.title ? `„${m.title}“` : 'Misija'}
        sub={`${MISSION_TYPES[m.type]?.label || ''}${m.dtg ? ' · ' + m.dtg : ''}`}
        right={
          editable && (
            <a class="btn btn-sm btn-primary" href="#/misija/redaguoti">
              <Icon name="edit" size={16} /> Redaguoti
            </a>
          )
        }
      />
      <main class="page">
        <a href="#/eiga/misija" class="btn btn-primary btn-block" style="margin-bottom:12px">
          <Icon name="mission" /> Eiga ir mano užduotys
        </a>
        <div class="card accent">
          <div class="kicker">2. Uždavinys</div>
          <p style="font-size:18px;font-weight:700;margin:4px 0 0">{m.task || <span class="muted">Dar neįrašytas.</span>}</p>
        </div>

        <Block title="Ketinimas">
          <KV rows={[['Tikslas', m.intent.purpose], ['Pagrindinės užduotys', m.intent.keyTasks.filter(Boolean).map((t, i) => `${i + 1}. ${t}`).join('\n')]]} />
          <div class="divider" style="margin:4px 0" />
          <div class="kicker">Galutinis rezultatas</div>
          <KV rows={[['OWN', m.intent.endState.own], ['ENY', m.intent.endState.eny], ['Vietovė', m.intent.endState.terrain], ['Civiliai', m.intent.endState.civ]]} />
        </Block>

        <div class="row between section-title">
          <span>Eiga – {m.phases.length} fazės</span>
          <a href="#/eiga/misija" style="text-transform:none;letter-spacing:0">Pagal roles →</a>
        </div>
        <div class="card">
          {m.phases.map((p, i) => (
            <div class="phase">
              <h3>
                {['I', 'II', 'III', 'IV', 'V', 'VI'][i] || i + 1}. {p.name}
              </h3>
              <div class="when">
                {p.start || '…'} → {p.end || '…'}
              </div>
              {p.enemy && (
                <p style="margin-top:6px">
                  <small class="kicker">Priešas: </small>
                  {p.enemy}
                </p>
              )}
              {p.actions && <p class="pre" style="margin-top:6px">{p.actions}</p>}
              {Object.entries(p.tasks || {})
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div class="task">
                    <div class="who">{keyLabel(pkg, k)}</div>
                    <div class="pre">{v}</div>
                  </div>
                ))}
              <KV rows={[['Parama ugnimi', p.fires], ['Inžinerinė parama', p.engineer], ['BV vieta', p.myLocation]]} />
            </div>
          ))}
          {!m.phases.length && <small>Fazių nėra.</small>}
        </div>

        <Block title="1. Situacija">
          <KV
            rows={[
              ['Orai', m.situation.weather],
              ['Vietovė', m.situation.terrain],
              ['Priešas', m.situation.enemy],
              ['Priešo TVEV', m.situation.enemyCOA],
              ['Aukštesnio vado uždavinys', m.situation.higherTask],
              ['Aukštesnio vado ketinimas', m.situation.higherIntent],
              ['Draugiškos pajėgos', m.situation.friendly],
              ['Kaimynai', m.situation.neighbours]
            ]}
          />
        </Block>

        <Block title="Koordinuojančios instrukcijos">
          <KV
            rows={[
              ['PIR', m.coord.ccir.pir],
              ['FFIR', m.coord.ccir.ffir],
              ['EEFI', m.coord.ccir.eefi],
              ['Saugumas', m.coord.security],
              ['Apribojimai', m.coord.restrictions],
              ['Nutraukimo kriterijai', m.coord.abort],
              ['Kita', m.coord.other]
            ]}
          />
          {m.coord.actionsOn.length > 0 && (
            <>
              <div class="kicker">Veiksmai jei…</div>
              {m.coord.actionsOn.map((a) => (
                <div class="task">
                  <div class="who">{a.situation}</div>
                  <div class="pre">{a.action}</div>
                </div>
              ))}
            </>
          )}
        </Block>

        <Block title="4. Aprūpinimas">
          <KV
            rows={[
              ['Sumanymas', m.sustainment.concept],
              ['Vanduo', m.sustainment.water],
              ['Maistas', m.sustainment.food],
              ['Šaudmenys', m.sustainment.ammo],
              ['MED parama', m.sustainment.med],
              ['WIA / KIA / MIA', m.sustainment.cas],
              ['Belaisviai', m.sustainment.pow],
              ['Kita', m.sustainment.other]
            ]}
          />
        </Block>

        <Block title="5. Vadovavimas ir ryšiai">
          <a href="#/rysiai" class="btn btn-sm">
            Ryšiai, PACE, slaptažodžiai <Icon name="chev" size={16} />
          </a>
        </Block>

        {m.summary && (
          <Block title="Vykdymo apibendrinimas">
            <p class="pre" style="margin:0">{m.summary}</p>
          </Block>
        )}

        <div class="btn-row" style="margin-top:16px">
          <button
            onClick={async () => {
              const r = await shareText(missionText(pkg), 'Misija');
              if (r === 'copied') toast('Nukopijuota – įklijuok į Signal');
            }}
          >
            <Icon name="share" /> Siųsti santrauką tekstu
          </button>
        </div>
      </main>
    </>
  );
}

// ---------------- Redagavimas ----------------
const EDIT_TABS = [
  { value: 'bendra', label: 'Bendra' },
  { value: 'fazes', label: 'Fazės' },
  { value: 'laikai', label: 'Laikai' },
  { value: 'situacija', label: 'Situacija' },
  { value: 'koord', label: 'Koord.' },
  { value: 'apr', label: 'Aprūpinimas' }
];

export function MissionEdit({ me }) {
  const s = useStore();
  const pkg = s.pkg;
  const m = pkg.sections.mission.data;
  const [tab, setTab] = useState('bendra');
  if (!can('mission', s)) {
    go('/misija');
    return null;
  }
  const set = (fn) => editSection('mission', (d) => (fn(d), d));
  const sq = squads(pkg);
  const taskKeys = [...sq.map((u) => u.id), ...HQ_KEYS];
  const drill = DRILLS[m.type];

  const applyType = (type) => {
    if (type === m.type) return;
    if (!confirm(`Pritaikyti šabloną „${MISSION_TYPES[type].label}“? Fazės ir „veiksmai jei“ bus pakeisti šablono tekstu (uždavinys, ketinimas ir laikai liks).`)) return;
    const t = missionTemplate(type);
    set((d) => {
      const g = defaultGroups(type, squads(pkg).map((u) => u.id));
      d.id = d.id || t.id;
      d.type = type;
      d.groups = g;
      d.phases = phasesFromDrill(type, g);
      d.now = null;
      d.coord.actionsOn = t.coord.actionsOn;
    });
  };

  return (
    <>
      <TopBar title="Misijos redagavimas" back="/misija" right={<a class="btn btn-sm btn-primary" href="#/misija">Baigti</a>} />
      <main class="page">
        <div style="position:sticky;top:64px;z-index:5;background:var(--bg);padding:6px 0 10px">
          <Seg value={tab} options={EDIT_TABS} onChange={setTab} />
        </div>

        {tab === 'bendra' && (
          <div class="stack">
            <Card title="Užduoties tipas">
              <Seg value={m.type} options={Object.entries(MISSION_TYPES).map(([value, v]) => ({ value, label: v.label }))} onChange={applyType} />
              <small style="display:block;margin-top:8px">Pasirinkus tipą užpildomos tipinės fazės ir užduotys pagal skyrius – toliau tik pataisai.</small>
            </Card>
            <Card title="Antraštė">
              <div class="stack">
                <Field label="Operacijos pavadinimas" value={m.title} onInput={(v) => set((d) => (d.title = v))} placeholder="GYNYBA" />
                <Field label="Įsakymo DTG" value={m.dtg} onInput={(v) => set((d) => (d.dtg = v))} placeholder={toDTG(new Date())} mono />
                <Field label="Nuorodos" multiline value={m.refs} onInput={(v) => set((d) => (d.refs = v))} placeholder="I MPK KI Nr. 1 „GYNYBA“, C priedas" />
                <Field label="Žemėlapiai" value={m.maps} onInput={(v) => set((d) => (d.maps = v))} />
              </div>
            </Card>
            <Card title="2. Uždavinys" kicker="Kas, ką (V+E), kur, kada, kodėl">
              <Field multiline rows={4} value={m.task} onInput={(v) => set((d) => (d.task = v))} placeholder="1 būrys NVK 11 1000C SPA26 vykdys … tam, kad …" />
            </Card>
            <Card title="Ketinimas">
              <div class="stack">
                <Field label="Tikslas" multiline value={m.intent.purpose} onInput={(v) => set((d) => (d.intent.purpose = v))} />
                <div class="kicker">Pagrindinės užduotys</div>
                {m.intent.keyTasks.map((t, i) => (
                  <Field value={t} placeholder={`${i + 1}.`} onInput={(v) => set((d) => (d.intent.keyTasks[i] = v))} />
                ))}
                <button class="btn-sm" onClick={() => set((d) => d.intent.keyTasks.push(''))}>
                  <Icon name="plus" size={16} /> Užduotis
                </button>
                <div class="kicker">Galutinis rezultatas</div>
                <Field label="OWN" value={m.intent.endState.own} onInput={(v) => set((d) => (d.intent.endState.own = v))} />
                <Field label="ENY" value={m.intent.endState.eny} onInput={(v) => set((d) => (d.intent.endState.eny = v))} />
                <Field label="Vietovė" value={m.intent.endState.terrain} onInput={(v) => set((d) => (d.intent.endState.terrain = v))} />
                <Field label="Civiliai" value={m.intent.endState.civ} onInput={(v) => set((d) => (d.intent.endState.civ = v))} />
              </div>
            </Card>
            <Card title="Vykdymo apibendrinimas">
              <Field multiline rows={5} value={m.summary} onInput={(v) => set((d) => (d.summary = v))} placeholder="3–5 sakiniai per visas fazes ir galutinį rezultatą." />
            </Card>
          </div>
        )}

        {tab === 'fazes' && (
          <div class="stack">
            {drill && (
              <Card title="Skyrių grupės" kicker={drill.label}>
                <div class="stack tight">
                  {sq.map((u) => (
                    <label class="row">
                      <span class="grow" style="font-weight:700">{u.name}</span>
                      <select style="width:auto;min-width:180px" value={m.groups?.[u.id] || ''} onChange={(e) => set((d) => reassignGroup(d, u.id, e.currentTarget.value))}>
                        <option value="">– nepaskirta –</option>
                        {Object.entries(drill.groups).map(([g, l]) => (
                          <option value={g}>{l}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <small style="display:block;margin-top:8px">Pakeitus grupę, skyriaus užduotys fazėse persirašo pagal standartinę eigą (jei jų netaisei ranka).</small>
                <button
                  class="btn-sm"
                  style="margin-top:8px"
                  onClick={() =>
                    confirm('Atkurti standartinę eigą? Visi fazių tekstai bus pakeisti standartiniais (grupės liks).') &&
                    set((d) => {
                      d.phases = phasesFromDrill(d.type, d.groups || defaultGroups(d.type, sq.map((u) => u.id)));
                      d.now = null;
                    })
                  }
                >
                  Atkurti standartinę eigą
                </button>
              </Card>
            )}
            {m.phases.map((p, i) => (
              <Collapse title={`${i + 1}. ${p.name || 'Fazė'}`} sub={`${p.start || '…'} → ${p.end || '…'}`} open={i === 0}>
                <div class="stack">
                  <Field label="Pavadinimas" value={p.name} onInput={(v) => set((d) => (d.phases[i].name = v))} />
                  <div class="grid2">
                    <Field label="Prasideda" value={p.start} onInput={(v) => set((d) => (d.phases[i].start = v))} />
                    <Field label="Baigiasi / signalas" value={p.end} onInput={(v) => set((d) => (d.phases[i].end = v))} />
                  </div>
                  <Field label="Tikėtini priešo veiksmai" multiline value={p.enemy} onInput={(v) => set((d) => (d.phases[i].enemy = v))} />
                  <Field label="Visi (bendri veiksmai)" multiline rows={4} value={p.actions} onInput={(v) => set((d) => (d.phases[i].actions = v))} />
                  <div class="kicker">Skyriai ir vadovybė</div>
                  {taskKeys.map((k) => (
                    <Field label={keyLabel(pkg, k)} multiline rows={2} value={p.tasks?.[k] || ''} onInput={(v) => set((d) => ((d.phases[i].tasks ||= {})[k] = v))} />
                  ))}
                  <details>
                    <summary class="muted" style="cursor:pointer;padding:6px 0">Rolės skyriuose (SKV, GV, KS, šauliai…)</summary>
                    <div class="stack" style="margin-top:8px">
                      {SQUAD_ROLE_KEYS.map((k) => (
                        <Field label={ROLES[k].label} multiline rows={2} value={p.tasks?.[k] || ''} onInput={(v) => set((d) => ((d.phases[i].tasks ||= {})[k] = v))} />
                      ))}
                    </div>
                  </details>
                  <details>
                    <summary class="muted" style="cursor:pointer;padding:6px 0">Užduotys grandims (nebūtina)</summary>
                    <div class="stack" style="margin-top:8px">
                      {sq.flatMap((u) => teamsOf(pkg, u.id)).map((t) => (
                        <Field label={t.name} multiline rows={2} value={p.tasks?.[t.id] || ''} onInput={(v) => set((d) => ((d.phases[i].tasks ||= {})[t.id] = v))} />
                      ))}
                    </div>
                  </details>
                  <Field label="Parama ugnimi" value={p.fires} onInput={(v) => set((d) => (d.phases[i].fires = v))} />
                  <Field label="Inžinerinė parama" value={p.engineer} onInput={(v) => set((d) => (d.phases[i].engineer = v))} />
                  <Field label="BV vieta fazės metu" value={p.myLocation} onInput={(v) => set((d) => (d.phases[i].myLocation = v))} />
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
            ))}
            <button onClick={() => set((d) => d.phases.push({ id: randomId(4), name: 'Nauja fazė', start: '', end: '', enemy: '', actions: '', tasks: {}, fires: '', engineer: '', myLocation: '' }))}>
              <Icon name="plus" /> Pridėti fazę
            </button>
          </div>
        )}

        {tab === 'laikai' && (
          <div class="stack">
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
        )}

        {tab === 'situacija' && (
          <div class="stack">
            <Card title="Orai ir vietovė">
              <div class="stack">
                <Field label="Orų analizė (faktai + išvados)" multiline rows={4} value={m.situation.weather} onInput={(v) => set((d) => (d.situation.weather = v))} />
                <Field label="Vietovės analizė (kliūtys, priartėjimo keliai, svarbi vietovė, stebėjimas, priedanga)" multiline rows={5} value={m.situation.terrain} onInput={(v) => set((d) => (d.situation.terrain = v))} />
              </div>
            </Card>
            <Card title="a. Priešiškos pajėgos">
              <div class="stack">
                <Field label="Situacija, išsidėstymas, pajėgumas, galimybės" multiline rows={5} value={m.situation.enemy} onInput={(v) => set((d) => (d.situation.enemy = v))} />
                <Field label="Priešo TVEV (tikėtiniausias veiksmų eigos variantas)" multiline rows={4} value={m.situation.enemyCOA} onInput={(v) => set((d) => (d.situation.enemyCOA = v))} />
              </div>
            </Card>
            <Card title="b. Draugiškos pajėgos">
              <div class="stack">
                <Field label="Aukštesnio vado uždavinys" multiline value={m.situation.higherTask} onInput={(v) => set((d) => (d.situation.higherTask = v))} hint="Pažodžiui iš kuopos įsakymo" />
                <Field label="Aukštesnio vado ketinimas" multiline value={m.situation.higherIntent} onInput={(v) => set((d) => (d.situation.higherIntent = v))} />
                <Field label="Kuopos sumanymas, parama" multiline value={m.situation.friendly} onInput={(v) => set((d) => (d.situation.friendly = v))} />
                <Field label="Kaimyniniai padaliniai (Š, R, P, V)" multiline rows={2} value={m.situation.neighbours} onInput={(v) => set((d) => (d.situation.neighbours = v))} />
              </div>
            </Card>
          </div>
        )}

        {tab === 'koord' && (
          <div class="stack">
            <Card title="CCIR / SVIP">
              <div class="stack">
                <Field label="PIR – žvalgybos informacijos poreikis" multiline value={m.coord.ccir.pir} onInput={(v) => set((d) => (d.coord.ccir.pir = v))} />
                <Field label="FFIR – draugiškoms pajėgoms būtina informacija" multiline value={m.coord.ccir.ffir} onInput={(v) => set((d) => (d.coord.ccir.ffir = v))} />
                <Field label="EEFI – saugotina informacija" multiline value={m.coord.ccir.eefi} onInput={(v) => set((d) => (d.coord.ccir.eefi = v))} />
              </div>
            </Card>
            <Card title="Saugumas ir apribojimai">
              <div class="stack">
                <Field label="Ginklų kontrolės statusas, parengtis, kontržvalgyba" multiline value={m.coord.security} onInput={(v) => set((d) => (d.coord.security = v))} />
                <Field label="Apribojimai" multiline value={m.coord.restrictions} onInput={(v) => set((d) => (d.coord.restrictions = v))} />
                <Field label="Užduoties nutraukimo kriterijai" multiline rows={2} value={m.coord.abort} onInput={(v) => set((d) => (d.coord.abort = v))} />
                <Field label="Kita (koordinaciniai taškai, ribos)" multiline value={m.coord.other} onInput={(v) => set((d) => (d.coord.other = v))} />
              </div>
            </Card>
            <div class="section-title">Veiksmai jei…</div>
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
        )}

        {tab === 'apr' && (
          <Card title="4. Aprūpinimas">
            <div class="stack">
              {[
                ['concept', 'Sumanymas (susietas su fazėmis, stūmimas / traukimas)'],
                ['water', 'Vanduo'],
                ['food', 'Maistas'],
                ['ammo', 'Šaudmenys'],
                ['med', 'MED parama, CCP'],
                ['cas', 'WIA / KIA / MIA'],
                ['pow', 'Belaisviai'],
                ['other', 'Kita (civilių evakuacija, remontas)']
              ].map(([k, l]) => (
                <Field label={l} multiline rows={2} value={m.sustainment[k]} onInput={(v) => set((d) => (d.sustainment[k] = v))} />
              ))}
            </div>
          </Card>
        )}
      </main>
    </>
  );
}

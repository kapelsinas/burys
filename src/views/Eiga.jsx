import { useEffect, useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Seg, Icon, toast } from '../components/ui.jsx';
import { setPhase, can, go } from '../lib/hooks.js';
import { taskKeysFor, taskLabel, phaseNow, squadOfMember } from '../lib/pkg.js';
import { DRILLS, ROLE_KEYS } from '../lib/eigos.js';
import { ROLES, MISSION_TYPES } from '../lib/templates.js';
import { hhmm } from '../lib/geo.js';
import { shareText } from '../lib/sync.js';
import { T } from '../components/Terms.jsx';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

// Vieningas žingsnių sąrašas: arba misijos fazės (BV pataisytos), arba standartinė eiga
export function buildSteps(pkg, me, src) {
  const m = pkg.sections.mission?.data;
  if (src === 'misija') {
    const keys = taskKeysFor(pkg, me);
    return (m?.phases || []).map((ph) => ({
      id: ph.id,
      name: ph.name,
      start: ph.start,
      end: ph.end,
      all: ph.actions,
      enemy: ph.enemy,
      entries: Object.entries(ph.tasks || {})
        .filter(([, v]) => v && v.trim())
        .map(([k, v]) => ({ key: k, label: taskLabel(pkg, k, m), text: v, mine: keys.includes(k) }))
        .sort((a, b) => b.mine - a.mine)
    }));
  }
  const d = DRILLS[src];
  if (!d) return [];
  const inSquad = !!squadOfMember(pkg, me);
  return d.steps.map((st) => ({
    id: st.id,
    name: st.name,
    start: st.start,
    end: st.end,
    all: st.all,
    entries: [
      ...Object.entries(st.groups || {}).map(([g, v]) => ({ key: g, label: d.groups[g], text: v, mine: inSquad })),
      ...ROLE_KEYS.filter((r) => st.roles?.[r]).map((r) => ({ key: r, label: ROLES[r].label, text: st.roles[r], mine: r === me?.role || r === ROLES[me?.role]?.like }))
    ]
      .filter((e) => e.text)
      .sort((a, b) => b.mine - a.mine)
  }));
}

function Step({ st, i, current, showAll, onHere, canSet }) {
  const mine = st.entries.filter((e) => e.mine);
  const others = st.entries.filter((e) => !e.mine);
  return (
    <div class={`step ${current ? 'now' : ''}`} id={`step-${i}`}>
      <div class="step-n">{i + 1}</div>
      <div class="step-b">
        <div class="row between top">
          <div class="grow">
            <h3>{st.name}</h3>
            <div class="when">
              {st.start || '…'} → {st.end || '…'}
            </div>
          </div>
          {current && <span class="chip accent">DABAR</span>}
        </div>
        {mine.map((e) => (
          <div class="task mine">
            <div class="who">{e.label}</div>
            <div class="pre"><T text={e.text} /></div>
          </div>
        ))}
        {st.all && (
          <div class="task all">
            <div class="who">Visi</div>
            <div class="pre"><T text={st.all} /></div>
          </div>
        )}
        {showAll &&
          others.map((e) => (
            <div class="task">
              <div class="who">{e.label}</div>
              <div class="pre"><T text={e.text} /></div>
            </div>
          ))}
        {st.enemy && showAll && (
          <div class="task">
            <div class="who">Priešas</div>
            <div class="pre">{st.enemy}</div>
          </div>
        )}
        {canSet && !current && (
          <button class="btn-sm btn-ghost" style="margin-top:6px" onClick={onHere}>
            Čia esame
          </button>
        )}
      </div>
    </div>
  );
}

function Learn({ steps, onClose }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const st = steps[i];
  const done = i >= steps.length;
  return (
    <div class="stack">
      <div class="row between">
        <b>{done ? 'Baigta' : `Žingsnis ${i + 1} iš ${steps.length}`}</b>
        <button class="btn-sm" onClick={onClose}>
          Baigti mokytis
        </button>
      </div>
      <div class="progress">
        <div style={{ width: `${(Math.min(i, steps.length) / steps.length) * 100}%` }} />
      </div>
      {done ? (
        <div class="card stack">
          <p style="margin:0">Visa eiga:</p>
          <ol style="margin:0;padding-left:22px">
            {steps.map((s) => (
              <li>{s.name}</li>
            ))}
          </ol>
          <button class="btn-primary" onClick={() => (setI(0), setOpen(false))}>
            Iš naujo
          </button>
        </div>
      ) : (
        <>
          {i > 0 && <small>Prieš tai: {steps[i - 1].name}</small>}
          <button class="card learn" onClick={() => setOpen(true)} disabled={open}>
            {!open ? (
              <>
                <div class="huge">?</div>
                <div>Koks {i + 1} žingsnis ir ką tu darai?</div>
                <small>Pagalvok, tada bakstelk</small>
              </>
            ) : (
              <div style="text-align:left;width:100%">
                <div class="kicker">{i + 1} žingsnis</div>
                <h3 style="margin:2px 0 6px">{st.name}</h3>
                <div class="when">
                  {st.start} → {st.end}
                </div>
                {st.entries
                  .filter((e) => e.mine)
                  .map((e) => (
                    <div class="task mine">
                      <div class="who">{e.label}</div>
                      <div class="pre"><T text={e.text} /></div>
                    </div>
                  ))}
                {st.all && (
                  <div class="task all">
                    <div class="who">Visi</div>
                    <div class="pre"><T text={st.all} /></div>
                  </div>
                )}
              </div>
            )}
          </button>
          <div class="btn-row">
            <button disabled={i === 0} onClick={() => (setI(i - 1), setOpen(false))}>
              ← Atgal
            </button>
            <button class="btn-primary" onClick={() => (setI(i + 1), setOpen(false))}>
              {open ? 'Toliau →' : 'Praleisti →'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function Eiga({ me, src: srcParam }) {
  const s = useStore();
  const pkg = s.pkg;
  const m = pkg.sections.mission?.data;
  const hasMission = !!m?.phases?.length;
  const src = srcParam && (srcParam === 'misija' ? hasMission : DRILLS[srcParam]) ? srcParam : hasMission ? 'misija' : m?.type && DRILLS[m.type] ? m.type : 'gynyba';
  const [showAll, setShowAll] = useState(false);
  const [learn, setLearn] = useState(false);
  const steps = buildSteps(pkg, me, src);
  const type = src === 'misija' ? m.type : src;
  const drill = DRILLS[type];
  const pn = src === 'misija' ? phaseNow(m, s.local) : null;
  const isBV = me?.role === 'BV' && can('mission', s);

  // Atidarius misijos eigą – nuslinkti iki dabartinės fazės
  useEffect(() => {
    if (src !== 'misija' || !pn || learn) return;
    document.getElementById(`step-${pn.i}`)?.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -80);
  }, [src, learn]);

  const options = [...(hasMission ? [{ value: 'misija', label: 'Misija' }] : []), ...Object.entries(DRILLS).map(([value, d]) => ({ value, label: d.label }))];

  return (
    <>
      <TopBar
        title="Eiga"
        sub={src === 'misija' ? `${MISSION_TYPES[m.type]?.label || ''}${m.title ? ` „${m.title}“` : ''}` : 'Standartinė eiga – mokymuisi'}
        right={
          <a class="btn btn-sm" href="#/misija">
            Įsakymas
          </a>
        }
      />
      <main class="page stack">
        <Seg value={src} options={options} onChange={(v) => go(`/eiga/${v}`)} />

        {learn ? (
          <Learn steps={steps} onClose={() => setLearn(false)} />
        ) : (
          <>
            {drill && (
              <div class="card tight">
                <div class="kicker" style="margin-bottom:4px">Svarbiausia – {drill.label.toLowerCase()}</div>
                <ul class="keypoints">
                  {drill.keyPoints.map((k) => (
                    <li>
                      <T text={k} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div class="row">
              <div class="grow">
                <Seg
                  value={showAll ? 'all' : 'me'}
                  onChange={(v) => setShowAll(v === 'all')}
                  options={[
                    { value: 'me', label: me ? `Mano (${ROLES[me.role]?.short || ''})` : 'Mano' },
                    { value: 'all', label: 'Visų' }
                  ]}
                />
              </div>
              <button class="btn-sm" onClick={() => setLearn(true)}>
                <Icon name="book" size={16} /> Mokytis
              </button>
            </div>

            {src === 'misija' && (
              <div class="banner">
                {pn ? (
                  <>
                    Dabar <b>{pn.i + 1} fazė</b> · {pn.src === 'bv' ? `nustatė BV ${hhmm(pn.at)}` : `pakeitei tu ${hhmm(pn.at)}`}.
                  </>
                ) : (
                  'Eiga dar neprasidėjo.'
                )}{' '}
                {isBV ? 'Tavo pakeista fazė visiems matoma po paskelbimo.' : 'BV fazę keičia visiems; gali pasislinkti ir pats (pvz. išgirdęs per radiją).'}
              </div>
            )}

            <div class="steps">
              {steps.map((st, i) => (
                <Step st={st} i={i} current={pn && pn.i === i} showAll={showAll} canSet={src === 'misija'} onHere={() => setPhase(i)} />
              ))}
            </div>
            {!steps.length && <div class="banner">Fazių nėra.</div>}

            {src === 'misija' && m.coord?.actionsOn?.length > 0 && (
              <>
                <div class="section-title">Veiksmai jei…</div>
                <div class="card tight">
                  {m.coord.actionsOn.map((a) => (
                    <div class="task">
                      <div class="who">{a.situation}</div>
                      <div class="pre">{a.action}</div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {isBV && src === 'misija' && pn && (
              <button
                onClick={async () => {
                  const r = await shareText(`${pkg.sections.meta.data.name}: ${pn.i + 1} fazė – ${m.phases[pn.i].name}`, 'Fazė');
                  if (r === 'copied') toast('Nukopijuota');
                }}
              >
                <Icon name="share" /> Pranešti fazę tekstu
              </button>
            )}
          </>
        )}
      </main>
    </>
  );
}

// Kortelė pradžios ekrane: ką darau dabar
export function NowCard({ pkg, me, s }) {
  const m = pkg.sections.mission?.data;
  const isBV = me?.role === 'BV' && can('mission', s);
  if (!m?.phases?.length) {
    return (
      <a href="#/eiga" class="card now-card" style="display:block;text-decoration:none;color:inherit">
        <div class="kicker">Eiga</div>
        <div style="font-weight:700">Misijos eiga dar neparengta.</div>
        <small>Mokykis standartines gynybos, puolimo ir pasalos eigas →</small>
      </a>
    );
  }
  const pn = phaseNow(m, s.local);
  const i = pn ? pn.i : 0;
  const ph = m.phases[i];
  const keys = taskKeysFor(pkg, me);
  const mine = keys.map((k) => ({ k, label: taskLabel(pkg, k, m), text: ph.tasks?.[k] })).filter((x) => x.text && x.text.trim());
  const next = m.phases[i + 1];
  const n = m.phases.length;
  return (
    <div class="card now-card">
      <div class="row between">
        <div class="kicker">
          {MISSION_TYPES[m.type]?.label} · {pn ? `${ROMAN[i] || i + 1} fazė iš ${n}` : 'dar neprasidėjo'}
        </div>
        {pn && <small>{pn.src === 'bv' ? `BV ${hhmm(pn.at)}` : `mano ${hhmm(pn.at)}`}</small>}
      </div>
      <h2 class="now-title">{pn ? ph.name : `Pirma: ${ph.name}`}</h2>
      <div class="when">
        {ph.start || '…'} → {ph.end || '…'}
      </div>
      {mine.map((x) => (
        <div class="task mine">
          <div class="who">{x.label}</div>
          <div class="pre"><T text={x.text} /></div>
        </div>
      ))}
      {ph.actions && (
        <div class="task all">
          <div class="who">Visi</div>
          <div class="pre"><T text={ph.actions} /></div>
        </div>
      )}
      {next && (
        <small style="display:block;margin-top:8px">
          Toliau: <b>{next.name}</b>
          {next.start ? ` – kai ${next.start.charAt(0).toLowerCase() + next.start.slice(1)}` : ''}
        </small>
      )}
      <div class="btn-row" style="margin-top:10px">
        <button class="btn-sm" aria-label="Ankstesnė fazė" disabled={!pn || i === 0} onClick={() => setPhase(i - 1)}>
          ◀
        </button>
        <a class="btn btn-sm" href="#/eiga" style="flex:3">
          Visa eiga
        </a>
        <button class="btn-sm btn-primary" aria-label="Kita fazė" disabled={pn && i >= n - 1} onClick={() => setPhase(pn ? i + 1 : 0)}>
          {pn ? '▶' : 'Pradėti'}
        </button>
      </div>
      {isBV && <small style="display:block;margin-top:6px">Fazę keiti visam būriui – paskelbk, kad pamatytų.</small>}
    </div>
  );
}

export function drillDoc(type) {
  const d = DRILLS[type];
  const L = [`# ${d.label}: eiga`, '', '**Svarbiausia:**', ...d.keyPoints.map((k) => `- ${k}`), ''];
  d.steps.forEach((st, i) => {
    L.push(`## ${i + 1}. ${st.name}`, '', `*${st.start} → ${st.end}*`, '', `**Visi:** ${st.all}`, '');
    const g = Object.entries(st.groups || {});
    if (g.length) L.push(...g.map(([k, v]) => `- **${d.groups[k]}:** ${v}`), '');
    const r = ROLE_KEYS.filter((k) => st.roles?.[k]);
    if (r.length) L.push(...r.map((k) => `- **${ROLES[k].short}** – ${st.roles[k]}`), '');
  });
  return L.join('\n');
}


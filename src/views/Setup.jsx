// Pirmo prisijungimo vedlys būrio vadui: būrys → vadovybė → skyriai → užduotis → kvietimai
import { useState } from 'preact/hooks';
import { useStore, updatePkg, getState, setState } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Field, Icon, QR, toast } from '../components/ui.jsx';
import { editSection, meOf, go } from '../lib/hooks.js';
import { squads, teamsOf, members, membersOfUnit, addMember, moveMember, roleShort } from '../lib/pkg.js';
import { ROLES, MISSION_TYPES, missionTemplate } from '../lib/templates.js';
import { defaultGroups, phasesFromDrill } from '../lib/eigos.js';
import { exampleMission } from '../lib/orderExamples.js';
import { demoSquadLines } from '../lib/demo.js';
import { inviteLink, shareText, copyText } from '../lib/sync.js';

const STEPS = ['Būrys', 'Vadovybė', 'Skyriai', 'Užduotis', 'Kvietimai'];
const RANKS = /^((?:kar\.|eil\.|grand\.|j\.\s?srž\.|srž\.|vyr\.\s?srž\.|ltn\.|j\.\s?ltn\.|vyr\.\s?ltn\.|kpt\.|kad\.)\s*)?(.*)$/i;
const ROLE_ALIASES = { SKV: 'SKV', SV: 'SKV', GV: 'GV', VŠ: 'GV', KS: 'KS', K: 'KS', KSP: 'KSP', KP: 'KSP', GS: 'GS', G: 'GS', GP: 'GSP', GSP: 'GSP', SG: 'SG', ŠG: 'SG', TS: 'TS', TŠ: 'TS', DR: 'DR', DRO: 'DR', S: 'S', Š: 'S' };

// „kar. J. Jonaitis, KS“ → { rank, name, role? }
function parseLine(line) {
  const [left, roleTxt] = line.split(/\s*[,;–-]\s*(?=[A-ZŠ]{1,3}\s*$)/);
  const m = left.trim().match(RANKS);
  const role = roleTxt ? ROLE_ALIASES[roleTxt.trim().toUpperCase()] : null;
  return { rank: (m[1] || '').trim(), name: m[2].trim(), role };
}

// Kas kuo bus: 1-as – SKV, 2-as ir 3-as – grandžių vadai, likę – šauliai pakaitomis į grandis
function planSquad(squad, teams, lines) {
  let gvIdx = 0;
  let n = 0;
  return lines.map((l) => {
    const p = parseLine(l);
    let role = p.role;
    if (!role) role = n === 0 ? 'SKV' : gvIdx < teams.length ? 'GV' : 'S';
    let unitId = squad.id;
    if (role === 'GV' && gvIdx < teams.length) unitId = teams[gvIdx++].id;
    else if (role !== 'SKV' && teams.length) unitId = teams[n % teams.length].id;
    n++;
    return { ...p, role, unitId };
  });
}

function setSquadCount(n) {
  editSection('units', (list) => {
    const sq = list.filter((u) => u.kind === 'squad');
    let out = [...list];
    for (let i = sq.length + 1; i <= n; i++) {
      const id = 's' + i;
      if (out.some((u) => u.id === id)) continue;
      out.push({ id, name: `${i} skyrius`, kind: 'squad', parentId: null, callsign: `S${i}` });
      out.push({ id: id + 'a', name: `${i} sk. A grandis`, kind: 'team', parentId: id, callsign: `S${i}A` });
      out.push({ id: id + 'b', name: `${i} sk. B grandis`, kind: 'team', parentId: id, callsign: `S${i}B` });
    }
    if (n < sq.length) {
      const pkg = getState().pkg;
      const drop = sq.slice(n).filter((u) => !membersOfUnit(pkg, u.id, true).length).map((u) => u.id);
      out = out.filter((u) => !drop.includes(u.id) && !drop.includes(u.parentId));
    }
    return out;
  });
  const pkg = getState().pkg;
  squads(pkg).forEach((u) => {
    if (!pkg.sections['members:' + u.id]) editSection('members:' + u.id, () => []);
  });
}

function Dots({ step, setStep }) {
  return (
    <div class="wiz-dots">
      {STEPS.map((l, i) => (
        <button class={i === step ? 'on' : i < step ? 'done' : ''} onClick={() => setStep(i)}>
          <span>{i < step ? '✓' : i + 1}</span>
          <small>{l}</small>
        </button>
      ))}
    </div>
  );
}

export function Setup() {
  const s = useStore();
  const pkg = s.pkg;
  const me = meOf(s);
  const [step, setStep] = useState(0);
  const meta = pkg.sections.meta.data;
  const sq = squads(pkg);
  const [texts, setTexts] = useState({});
  const [hq, setHq] = useState(() => Object.fromEntries(['BVP', 'RYS', 'PAR'].map((r) => [r, members(pkg).find((m) => m.role === r)?.name || ''])));
  const m = pkg.sections.mission.data;

  if (me?.role !== 'BV') {
    go('/');
    return null;
  }

  const saveHq = () => {
    updatePkg((p) => {
      let q = p;
      for (const r of ['BVP', 'RYS', 'PAR']) {
        const txt = (hq[r] || '').trim();
        if (!txt) continue;
        const { rank, name } = parseLine(txt);
        const ex = members(q).find((x) => x.role === r);
        q = ex ? moveMember(q, ex.id, { name, rank: rank || ex.rank }, s.meId) : addMember(q, { name, rank, role: r, unitId: 'hq' }, s.meId);
      }
      return q;
    });
  };

  const saveSquads = () => {
    let added = 0;
    updatePkg((p) => {
      let q = p;
      for (const u of squads(q)) {
        const lines = (texts[u.id] || '').split('\n').map((l) => l.trim()).filter(Boolean);
        for (const x of planSquad(u, teamsOf(q, u.id), lines)) {
          q = addMember(q, { name: x.name, rank: x.rank, role: x.role, unitId: x.unitId }, s.meId);
          added++;
        }
      }
      return q;
    });
    setTexts({});
    if (added) toast(`Pridėta karių: ${added}`);
  };

  const finish = () => {
    setState({ settings: { ...s.settings, setupDone: true } });
    go('/');
  };

  const next = () => {
    if (step === 1) saveHq();
    if (step === 2) saveSquads();
    setStep(Math.min(step + 1, STEPS.length - 1));
  };

  const link = inviteLink({ memberId: null });

  return (
    <>
      <TopBar title="Būrio paruošimas" back="/" />
      <main class="page stack">
        <Dots step={step} setStep={setStep} />

        {step === 0 && (
          <div class="card stack">
            <Field label="Būrio pavadinimas" value={meta.name} onInput={(v) => editSection('meta', (d) => ({ ...d, name: v }))} placeholder="1 būrys, I MPK" />
            <Field label="Tavo šaukinys" value={me.callsign || ''} onInput={(v) => updatePkg((p) => moveMember(p, me.id, { callsign: v.toUpperCase() }, s.meId))} mono placeholder="A1" />
            <div class="field">
              Skyrių skaičius
              <div class="seg">
                {[1, 2, 3, 4].map((n) => (
                  <button type="button" class={sq.length === n ? 'on' : ''} onClick={() => setSquadCount(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <small>Kiekvienas skyrius turi A ir B grandis. Pavadinimus pakeisi „Sudėtyje“.</small>
          </div>
        )}

        {step === 1 && (
          <div class="card stack">
            {['BVP', 'RYS', 'PAR'].map((r) => (
              <Field label={ROLES[r].label} value={hq[r]} onInput={(v) => setHq({ ...hq, [r]: v })} placeholder="kar. V. Pavardenis" />
            ))}
            <small>Galima palikti tuščią ir pridėti vėliau.</small>
          </div>
        )}

        {step === 2 && (
          <div class="stack">
            <small>
              Po vieną karį eilutėje. Pirmas – skyriaus vadas, antras ir trečias – vyr. šauliai (grandžių vadai), kiti – šauliai. Pareigas gali nurodyti po kablelio: <span class="mono">kar. J. Jonaitis, K</span> (SV, VŠ, K, KP, G, GP, TŠ, ŠG, DRO, Š)
            </small>
            <button class="btn-sm btn-ghost" style="align-self:flex-start" onClick={() => setTexts(Object.fromEntries(sq.map((u, i) => [u.id, texts[u.id] || demoSquadLines(i % 3)])))}>
              <Icon name="book" size={16} /> Užpildyti pavyzdžiu (po 14 karių)
            </button>
            {sq.map((u) => {
              const lines = (texts[u.id] || '').split('\n').map((l) => l.trim()).filter(Boolean);
              const plan = planSquad(u, teamsOf(pkg, u.id), lines);
              const existing = membersOfUnit(pkg, u.id, true);
              return (
                <div class="card stack tight">
                  <b>{u.name}</b>
                  {existing.length > 0 && (
                    <small>
                      Jau yra: {existing.map((x) => `${roleShort(x.role)} ${x.name}`).join(', ')}
                    </small>
                  )}
                  <textarea rows={4} aria-label={`${u.name} kariai`} value={texts[u.id] || ''} onInput={(e) => setTexts({ ...texts, [u.id]: e.currentTarget.value })} placeholder={'kar. J. Jonaitis\nkar. P. Petraitis\nkar. A. Antanaitis\nkar. K. Kazlauskas, KS'} />
                  {plan.length > 0 && (
                    <div class="row wrap">
                      {plan.map((x) => (
                        <span class="chip">
                          {ROLES[x.role]?.short} {x.name}
                          {x.unitId !== u.id ? ` · ${x.unitId.slice(-1).toUpperCase()}` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {step === 3 && (
          <div class="card stack">
            <div class="field">
              Kokia užduotis?
              <div class="seg">
                {['gynyba', 'puolimas', 'pasala'].map((t) => (
                  <button
                    type="button"
                    class={m.type === t ? 'on' : ''}
                    onClick={() =>
                      editSection('mission', (d) => {
                        const g = defaultGroups(t, sq.map((u) => u.id));
                        const base = missionTemplate(t);
                        return { ...d, id: d.id || base.id, type: t, groups: g, phases: phasesFromDrill(t, g), now: null, coord: { ...d.coord, actionsOn: base.coord.actionsOn } };
                      })
                    }
                  >
                    {MISSION_TYPES[t].label}
                  </button>
                ))}
              </div>
            </div>
            <small>Standartinė eiga ir kiekvieno užduotys atsiras iš karto. Įsakymą pildysi „Įsakymas → Redaguoti“.</small>
            <button
              class="btn-sm btn-ghost"
              onClick={() => {
                if (!confirm('Užpildyti įsakymą pavyzdžiu? Vėliau pataisysi pagal savo užduotį.')) return;
                const base = missionTemplate(m.type);
                base.id = m.id || base.id;
                editSection('mission', () => exampleMission(m.type, base, sq.map((u) => u.id)));
                toast('Pavyzdys įkeltas');
              }}
            >
              <Icon name="book" size={16} /> Užpildyti pavyzdžiu (mokymuisi)
            </button>
          </div>
        )}

        {step === 4 && (
          <div class="card stack">
            <b>Bendras kvietimas</b>
            <small>Karys nuskenuoja QR (arba gauna nuorodą per Signal) ir pasirenka save iš sąrašo.</small>
            <QR text={link} />
            <div class="btn-row">
              <button class="btn-primary" onClick={async () => (await shareText(link, 'BŪRYS kvietimas')) === 'copied' && toast('Nukopijuota')}>
                <Icon name="share" /> Siųsti
              </button>
              <button onClick={async () => (await copyText(link), toast('Nukopijuota'))}>
                <Icon name="copy" /> Kopijuoti
              </button>
            </div>
            {!s.gh.token && (
              <div class="banner warn">
                Kad kariai gautų būrį ir atnaujinimus, pirma paskelbk jį: <a href="#/sinchronizacija">Sinchronizacija</a>.
              </div>
            )}
            <small>Asmeninius kvietimus (su rolės priskyrimu) rasi „Sudėtyje“ prie kiekvieno kario.</small>
          </div>
        )}

        <div class="btn-row">
          {step > 0 && <button onClick={() => setStep(step - 1)}>Atgal</button>}
          {step < STEPS.length - 1 ? (
            <button class="btn-primary" onClick={next}>
              {step === 2 && Object.values(texts).some((t) => t.trim()) ? 'Pridėti ir toliau' : 'Toliau'}
            </button>
          ) : (
            <button class="btn-primary" onClick={finish}>
              <Icon name="check" /> Baigti
            </button>
          )}
        </div>
      </main>
    </>
  );
}

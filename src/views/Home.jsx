import { useStore, setState, updateLocal } from '../lib/store.js';
import { TopBar, SyncChip } from '../app.jsx';
import { Card, Collapse, Icon, useNow, Empty } from '../components/ui.jsx';
import { members, roleLabel, roleShort, unitById, squadOfMember, membersOfUnit, tasksFor, phaseNow, currentPassword, runningPassword, statusOf, personnelSummary } from '../lib/pkg.js';
import { NowCard } from './Eiga.jsx';
import { DUTIES, CHECKLISTS, ROLES } from '../lib/templates.js';
import { toDTG, hhmm, fmtCountdown, distance, bearing, toMils, fmtDist, toMGRS } from '../lib/geo.js';
import { unpublishedSections } from '../lib/sync.js';
import { ceColor } from '../lib/templates.js';

const THEMES = ['dark', 'night', 'day'];
const THEME_LABEL = { dark: 'Tamsus', night: 'Naktinis (raudonas)', day: 'Dienos' };

export function ThemeButton() {
  const s = useStore();
  const t = s.settings.theme || 'dark';
  const next = THEMES[(THEMES.indexOf(t) + 1) % THEMES.length];
  return (
    <button class="icon-btn" aria-label={'Tema: ' + THEME_LABEL[next]} title={'Perjungti: ' + THEME_LABEL[next]} onClick={() => setState({ settings: { ...s.settings, theme: next } })}>
      <Icon name={t === 'day' ? 'sun' : 'moon'} />
    </button>
  );
}

export function nextTimes(mission, now) {
  const list = (mission?.times || [])
    .map((t) => ({ ...t, d: new Date(t.time) }))
    .filter((t) => !isNaN(t.d))
    .sort((a, b) => a.d - b.d);
  const next = list.find((t) => t.d > now);
  return { list, next };
}

function Who({ pkg, m }) {
  return (
    <div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)">
      <span class="role-badge">{roleShort(m.role)}</span>
      <div class="grow">
        <div style="font-weight:600">{m.rank ? m.rank + ' ' : ''}{m.name}</div>
        <small>{unitById(pkg, m.unitId)?.name}{m.callsign ? ' · ' + m.callsign : ''}</small>
      </div>
      {statusOf(pkg, m.id) !== 'OK' && <span class="chip bad">{statusOf(pkg, m.id)}</span>}
    </div>
  );
}

export function Home({ me }) {
  const s = useStore();
  const now = useNow(15000);
  const pkg = s.pkg;
  const meta = pkg.sections.meta.data;
  const mission = pkg.sections.mission?.data;
  const comms = pkg.sections.comms?.data;
  const notices = pkg.sections.notices?.data || [];
  const unread = notices.filter((n) => !s.local.readNotices.includes(n.id) && (n.to === 'all' || !n.to || n.to === squadOfMember(pkg, me)?.id || n.to === me?.unitId || n.to === me?.role));
  const { list: times, next } = nextTimes(mission, now);
  const pw = currentPassword(comms, now);
  const run = runningPassword(comms, now);

  if (!me) {
    return (
      <>
        <TopBar title={meta.name} right={<SyncChip />} />
        <main class="page stack">
          <div class="banner warn">Tavo vietos būrio sudėtyje nebėra arba ji dar neparsisiųsta. Paprašyk BV naujo kvietimo arba pasirink save:</div>
          <select onChange={(e) => setState({ meId: e.currentTarget.value })}>
            <option value="">– pasirink –</option>
            {members(pkg).map((m) => (
              <option value={m.id}>{m.name} – {roleLabel(m.role)}</option>
            ))}
          </select>
        </main>
      </>
    );
  }

  const squad = squadOfMember(pkg, me);
  const phases = tasksFor(pkg, me);
  const cur = phaseNow(mission, s.local);
  const myChecks = [...CHECKLISTS.ALL, ...(CHECKLISTS[me.role] || [])];
  const checks = s.local.checks || {};
  const pending = unpublishedSections();

  return (
    <>
      <TopBar
        title={meta.name}
        sub={`${me.rank ? me.rank + ' ' : ''}${me.name} · ${roleLabel(me.role)}`}
        right={
          <>
            <SyncChip />
            <ThemeButton />
          </>
        }
      />
      <main class="page">
        {unread.length > 0 && (
          <a href="#/pranesimai" class="card accent" style="display:block;text-decoration:none;color:inherit;margin-bottom:12px">
            <div class="row">
              <Icon name="bell" />
              <div class="grow">
                <div class="kicker">Nauji pranešimai: {unread.length}</div>
                <div style="font-weight:700">{unread[0].text.slice(0, 120)}</div>
              </div>
            </div>
          </a>
        )}

        <NowCard pkg={pkg} me={me} s={s} />

        <div class="grid2">
          <div class="card tight">
            <div class="kicker">Dabar</div>
            <div class="big mono">{toDTG(now).slice(0, 8)}</div>
            <small class="mono">{toDTG(now).slice(9)}</small>
          </div>
          <div class="card tight">
            <div class="kicker">Kitas laikas</div>
            {next ? (
              <>
                <div class="big mono">{hhmm(next.d)}</div>
                <small class="countdown">{next.label} · {fmtCountdown(next.d - now)}</small>
              </>
            ) : (
              <div class="muted">–</div>
            )}
          </div>
        </div>

        <div class="card" style="margin-top:12px">
          <div class="row between">
            <div>
              <div class="kicker">Slaptažodis {pw ? `${pw.from || ''}–${pw.to || ''}` : ''}</div>
              <div class="huge mono">{pw ? `${pw.challenge} / ${pw.reply}` : '–'}</div>
            </div>
          </div>
          <div class="divider" />
          <div class="kv">
            <dt>Greitas ({run.even ? 'lyginė' : 'nelyginė'} d.)</dt>
            <dd class="mono">{run.text || '–'}</dd>
            {comms?.recognition?.day && (
              <>
                <dt>Atpažinimas dieną</dt>
                <dd>{comms.recognition.day}</dd>
              </>
            )}
            {comms?.recognition?.night && (
              <>
                <dt>Atpažinimas naktį</dt>
                <dd>{comms.recognition.night}</dd>
              </>
            )}
          </div>
          <a href="#/rysiai" class="btn btn-sm btn-ghost" style="margin-top:10px">
            PACE, šaukiniai, kodiniai žodžiai <Icon name="chev" size={16} />
          </a>
        </div>

        <RoleCard me={me} pkg={pkg} pending={pending} s={s} />

        <div class="section-title">Uždavinys</div>
        <a href="#/misija" class="card" style="display:block;text-decoration:none;color:inherit">
          {mission?.task ? <p style="font-weight:700;margin:0">{mission.task}</p> : <span class="muted">Misija dar neužpildyta.</span>}
        </a>

        <div class="row between section-title">
          <span>Mano užduotys pagal fazes</span>
          <a href="#/eiga" style="text-transform:none;letter-spacing:0">Visa eiga →</a>
        </div>
        {phases.length === 0 && <Empty>Fazių dar nėra.</Empty>}
        <div class="stack tight">
          {phases.map(({ phase, items }, i) => (
            <Collapse title={`${i + 1}. ${phase.name}${cur && cur.i === i ? ' · DABAR' : ''}`} sub={[phase.start, phase.end].filter(Boolean).join(' → ')} open={cur ? cur.i === i : i === 0}>
              {items.map((it) => (
                <div class="task mine">
                  <div class="who">{it.label}</div>
                  <div class="pre">{it.text}</div>
                </div>
              ))}
              {phase.actions && (
                <div class="task all">
                  <div class="who">Visi</div>
                  <div class="pre">{phase.actions}</div>
                </div>
              )}
            </Collapse>
          ))}
        </div>

        {times.length > 0 && (
          <>
            <div class="section-title">Laikai</div>
            <div class="card tight timeline">
              {times.map((t) => (
                <div class={`t ${t.d < now ? 'past' : ''} ${next && t.id === next.id ? 'next' : ''}`}>
                  <span class="mono">{toDTG(t.d).slice(0, 8)}</span>
                  <span>{t.label}{t.nvk ? ' (NVK)' : ''}</span>
                  <small class="countdown">{t.d > now ? fmtCountdown(t.d - now) : ''}</small>
                </div>
              ))}
            </div>
          </>
        )}

        {squad && me.role !== 'SKV' && (
          <>
            <div class="section-title">{squad.name}</div>
            <div class="card tight">
              {membersOfUnit(pkg, squad.id).map((m) => (
                <Who pkg={pkg} m={m} />
              ))}
            </div>
          </>
        )}

        <div class="section-title">Mano pareigos</div>
        <Collapse title={roleLabel(me.role)} sub="Ką privalau daryti">
          <ul style="margin:0;padding-left:18px">
            {(DUTIES[me.role] || DUTIES.KT).map((d) => (
              <li style="margin-bottom:4px">{d}</li>
            ))}
          </ul>
        </Collapse>
        <div style="height:8px" />
        <Collapse title="Patikra prieš išvykstant" sub={`${myChecks.filter((c) => checks[c]).length} / ${myChecks.length}`}>
          {myChecks.map((c) => (
            <label class={`check ${checks[c] ? 'done' : ''}`}>
              <input type="checkbox" checked={!!checks[c]} onChange={(e) => updateLocal((l) => ({ ...l, checks: { ...l.checks, [c]: e.currentTarget.checked } }))} />
              <span>{c}</span>
            </label>
          ))}
          <button class="btn-sm" onClick={() => updateLocal((l) => ({ ...l, checks: {} }))}>
            Išvalyti
          </button>
        </Collapse>
      </main>
    </>
  );
}

function RoleCard({ me, pkg, pending, s }) {
  const role = me.role;
  if (role === 'BV') {
    const all = members(pkg);
    const mission = pkg.sections.mission.data;
    const steps = [
      { ok: all.length > 4, label: `Sudėtis (${all.length} kar.)`, href: '#/sudetis' },
      { ok: !!mission.task, label: 'Misija ir fazės', href: '#/misija/redaguoti' },
      { ok: (pkg.sections.comms.data.passwords || []).length > 0, label: 'Ryšiai ir slaptažodžiai', href: '#/rysiai' },
      { ok: (pkg.sections.map.data.features || []).length > 0, label: 'Žemėlapio taškai', href: '#/zemelapis' },
      { ok: !!s.gh.token, label: 'Skelbimas internetu', href: '#/sinchronizacija' }
    ];
    return (
      <Card title="Valdymas" kicker="Būrio vadas" class="accent" style="margin-top:12px">
        <div class="stack tight">
          {steps.map((st) => (
            <a href={st.href} class="row" style="text-decoration:none;color:inherit;padding:4px 0">
              <span class={`dot ${st.ok ? 'ok' : 'warn'}`} />
              <span class="grow">{st.label}</span>
              <Icon name="chev" size={16} />
            </a>
          ))}
        </div>
        <div class="btn-row" style="margin-top:12px">
          <a class="btn btn-primary" href="#/sudetis">
            <Icon name="users" /> Kvietimai
          </a>
          <a class="btn" href="#/sinchronizacija">
            <Icon name="upload" /> Skelbti{pending.length ? ` (${pending.length})` : ''}
          </a>
        </div>
      </Card>
    );
  }
  if (role === 'SKV') {
    const squad = squadOfMember(pkg, me);
    if (!squad) return null;
    return (
      <Card title={squad.name} kicker="Mano skyrius" class="accent" style="margin-top:12px" action={<a class="btn btn-sm" href={`#/sudetis/${squad.id}`}>Tvarkyti</a>}>
        {membersOfUnit(pkg, squad.id).map((m) => (
          <Who pkg={pkg} m={m} />
        ))}
        {pending.length > 0 && (
          <a class="btn btn-sm btn-primary" style="margin-top:10px" href="#/sinchronizacija">
            Išsiųsti pakeitimus BV ({pending.length})
          </a>
        )}
      </Card>
    );
  }
  if (role === 'GV') {
    const team = unitById(pkg, me.unitId);
    if (!team || team.kind !== 'team') return null;
    return (
      <Card title={team.name} kicker="Mano grandis" style="margin-top:12px">
        {members(pkg).filter((m) => m.unitId === team.id).map((m) => (
          <Who pkg={pkg} m={m} />
        ))}
      </Card>
    );
  }
  if (role === 'BVP') {
    const { total, ok, pct } = personnelSummary(pkg);
    const all = { length: total };
    return (
      <Card title="Aprūpinimas" kicker="BVP" class="accent" style="margin-top:12px">
        <div class="row between">
          <div>
            <div class="kicker">Personalas</div>
            <div class="big">{ok}/{all.length} · {pct}%</div>
          </div>
          <span class={`chip ${pct >= 80 ? 'ok' : pct >= 60 ? 'warn' : 'bad'}`}>{ceColor(pct)}</span>
        </div>
        <div class="btn-row" style="margin-top:10px">
          <a class="btn btn-primary" href="#/inventorius">
            <Icon name="box" /> Inventorius
          </a>
          <a class="btn" href="#/raportai/sitrep">SITREP</a>
        </div>
      </Card>
    );
  }
  if (role === 'PAR') {
    const ccp = (pkg.sections.map.data.features || []).filter((f) => f.kind === 'CCP');
    const active = (s.local.casualties || []).filter((c) => c.state !== 'evakuotas').length;
    return (
      <Card title="Medikas" kicker="Paramedikas" class="accent" style="margin-top:12px">
        <div class="kv">
          <dt>Sužeistieji CCP</dt>
          <dd class="big">{active}</dd>
          {ccp.map((f) => (
            <>
              <dt>{f.name}</dt>
              <dd class="mono">{toMGRS(f.coords[0][0], f.coords[0][1])}</dd>
            </>
          ))}
        </div>
        <div class="btn-row" style="margin-top:10px">
          <a class="btn btn-primary" href="#/medikas">
            <Icon name="med" /> Sužeistieji
          </a>
          <a class="btn" href="#/raportai/medevac">MEDEVAC</a>
        </div>
      </Card>
    );
  }
  if (role === 'RYS') {
    const c = pkg.sections.comms.data;
    return (
      <Card title="Ryšiai" kicker="Ryšininkas" class="accent" style="margin-top:12px" action={<a class="btn btn-sm" href="#/rysiai">Atidaryti</a>}>
        <table class="simple">
          <tr>
            <th>Tinklas</th>
            <th>P</th>
            <th>A</th>
          </tr>
          {(c.nets || []).map((n) => (
            <tr>
              <td>{n.name}</td>
              <td class="mono">{n.primary || '–'}</td>
              <td class="mono">{n.alt || '–'}</td>
            </tr>
          ))}
        </table>
        {c.radioChecks && <p style="margin-top:8px"><small>Ryšio patikros: </small>{c.radioChecks}</p>}
      </Card>
    );
  }
  return null;
}

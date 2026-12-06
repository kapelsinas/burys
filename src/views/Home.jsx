import { useStore, setState, updateLocal } from '../lib/store.js';
import { can } from '../lib/hooks.js';
import { isDemo } from '../lib/demo.js';
import { TopBar, SyncChip } from '../app.jsx';
import { Card, Collapse, Icon, useNow, Empty } from '../components/ui.jsx';
import { members, roleLabel, roleShort, unitById, squadOfMember, membersOfUnit, tasksFor, phaseNow, currentPassword, runningPassword, statusOf, personnelSummary } from '../lib/pkg.js';
import { NowCard } from './Eiga.jsx';
import { InstallHint } from '../components/Install.jsx';
import { PhotoThumb } from '../components/Photo.jsx';
import { T } from '../components/Terms.jsx';
import { DUTIES, DUTIES_SOURCE, CHECKLISTS, ROLES } from '../lib/templates.js';
import { toDTG, hhmm, fmtCountdown } from '../lib/geo.js';
import { cpData, canCp, myOut, guardNow, myShifts, OUT_TYPES } from '../lib/cp.js';
import { dur } from './Cp.jsx';
import { unpublishedSections } from '../lib/sync.js';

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
  const t = now.getTime();
  const pkg = s.pkg;
  const meta = pkg.sections.meta.data;
  const mission = pkg.sections.mission?.data;
  const comms = pkg.sections.comms?.data;
  const notices = pkg.sections.notices?.data || [];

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

  const unread = notices.filter((n) => !s.local.readNotices.includes(n.id) && (n.to === 'all' || !n.to || n.to === squadOfMember(pkg, me)?.id || n.to === me?.unitId || n.to === me?.role));
  const { list: times, next } = nextTimes(mission, now);
  const pw = currentPassword(comms, now);
  const cp = cpData(pkg, t);
  const isCp = canCp(s);
  const out = myOut(cp, me.id);
  const gN = guardNow(pkg, t);
  const myG = myShifts(pkg, me.id, t)[0];
  const squad = squadOfMember(pkg, me);
  const myChecks = [...CHECKLISTS.ALL, ...(CHECKLISTS[me.role] || [])];
  const checks = s.local.checks || {};
  const pending = unpublishedSections();
  const names = (x) => x.ids.map((id) => members(pkg).find((m) => m.id === id)?.name || '…').join(', ');

  // Svarbiausia dabar: tik tai, kas reikalauja dėmesio
  const alerts = [];
  if (isCp) {
    for (const o of cp.active.filter((o) => o.late)) alerts.push({ cls: 'bad', icon: 'flag', href: '#/vadaviete', title: `${o.cs || OUT_TYPES[o.type]} vėluoja ${dur(o.late)}`, sub: `Turėjo grįžti ${hhmm(o.until)}${o.w ? ' · W: ' + (o.w.length > 70 ? o.w.slice(0, 70) + '…' : o.w) : ''}` });
    for (const o of cp.active.filter((o) => !o.late && o.ckLate)) alerts.push({ cls: 'warn', icon: 'radio', href: '#/vadaviete', title: `Ryšio patikra: ${o.cs || OUT_TYPES[o.type]}`, sub: `Paskutinis ryšys prieš ${dur(t - o.last)}` });
  }
  if (out) alerts.push({ cls: out.late ? 'bad' : 'accent', icon: 'flag', href: '#/vadaviete', title: `Esi išėjęs: ${out.cs || OUT_TYPES[out.type]} → ${out.dest}`, sub: out.late ? `Vėluoji ${dur(out.late)} – susisiek su vadaviete!` : `Grįžti iki ${hhmm(out.until)} (liko ${dur(out.until - t)})` });
  if (myG) {
    const nowG = myG.from <= t;
    if (nowG || myG.from - t < 6 * 3600e3) alerts.push({ cls: nowG ? 'accent' : '', icon: 'bell', href: '#/vadaviete/budejimas', title: nowG ? `Budi DABAR iki ${hhmm(myG.to)}` : `Tavo budėjimas ${hhmm(myG.from)}–${hhmm(myG.to)}`, sub: nowG ? myG.post || 'Pasibaigus – pažadink pamainą' : `${fmtCountdown(myG.from - t)}${myG.post ? ' · ' + myG.post : ''}` });
  }
  if (unread.length) alerts.push({ cls: 'warn', icon: 'bell', href: '#/pranesimai', title: `Nauji pranešimai: ${unread.length}`, sub: unread[0].text.slice(0, 90) });
  if (isDemo(pkg) && me.role === 'BV') alerts.push({ cls: 'accent', icon: 'users', href: '#/sudetis', title: 'Demo būrys – išbandyk', sub: 'Sudėtis → karys → „Žiūrėti jo akimis“. Tikram būriui: Nustatymai → Ištrinti viską.' });
  if (me.role === 'BV' && !s.settings.setupDone) alerts.push({ cls: 'accent', icon: 'users', href: '#/pradzia', title: 'Paruošk būrį', sub: 'Skyriai, kariai, užduotis ir kvietimai – 5 žingsniai' });
  if (pending.length && !isDemo(pkg) && (me.role === 'BV' || can('members:' + (squad?.id || ''), s) || isCp)) alerts.push({ cls: '', icon: 'upload', href: '#/sinchronizacija', title: s.gh.token ? `Nepaskelbta: ${pending.length}` : `Neišsiųsta BV: ${pending.length}`, sub: s.gh.token ? 'Paskelbs automatiškai, kai bus internetas' : 'Išsiųsk per „Keistis šalia“ arba skelbimą' });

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
      <main class="page stack">
        <InstallHint />

        {alerts.length > 0 && (
          <div class="stack tight">
            {alerts.map((a) => (
              <a href={a.href} class={`alert ${a.cls}`}>
                <Icon name={a.icon} />
                <div class="grow">
                  <b>{a.title}</b>
                  {a.sub && <small>{a.sub}</small>}
                </div>
                <Icon name="chev" size={16} />
              </a>
            ))}
          </div>
        )}

        <div class="status-row">
          <div>
            <div class="kicker">Dabar</div>
            <div class="v mono">{hhmm(now)}</div>
            <small class="mono">{toDTG(now).slice(0, 2) + ' ' + toDTG(now).slice(8)}</small>
          </div>
          <a href="#/misija">
            <div class="kicker">Kitas laikas</div>
            {next ? (
              <>
                <div class="v mono">{hhmm(next.d)}</div>
                <small class="countdown">{next.label}</small>
              </>
            ) : (
              <div class="v muted">–</div>
            )}
          </a>
          {(isCp || cp.active.length > 0 || gN.cur.length > 0) && (
            <a href={cp.active.length || isCp ? '#/vadaviete' : '#/vadaviete/budejimas'}>
              <div class="kicker">{cp.active.length || isCp ? 'Lauke' : 'Budi'}</div>
              {cp.active.length || isCp ? (
                <>
                  <div class="v">{cp.active.reduce((a, o) => a + o.n, 0)}</div>
                  <small>{cp.active.length} gr.</small>
                </>
              ) : (
                <div class="v" style="font-size:15px">{gN.cur.map(names).join(', ')}</div>
              )}
            </a>
          )}
        </div>

        <a href="#/rysiai" class="card pw-card">
          <div class="grow">
            <div class="kicker">Slaptažodis{pw?.until ? ` · iki ${hhmm(new Date(pw.until))}` : ''}</div>
            <div class="huge mono">{pw ? `${pw.challenge} / ${pw.reply}` : '–'}</div>
            {pw?.next && (
              <small class="mono">
                Po to: {pw.next.challenge} / {pw.next.reply}
              </small>
            )}
          </div>
          {pw?.visual?.q && <PhotoThumb id={pw.visual.q} label="Klaus." size={54} />}
          {pw?.visual?.a && <PhotoThumb id={pw.visual.a} label="Ats." size={54} />}
        </a>

        <NowCard pkg={pkg} me={me} s={s} />

        <QuickActions me={me} pkg={pkg} s={s} isCp={isCp} />

        <div class="stack tight">
          {times.length > 0 && (
            <Collapse title="Laikai" sub={next ? `Kitas: ${next.label} ${hhmm(next.d)} · ${fmtCountdown(next.d - now)}` : ''}>
              <div class="timeline">
                {times.map((x) => (
                  <div class={`t ${x.d < now ? 'past' : ''} ${next && x.id === next.id ? 'next' : ''}`}>
                    <span class="mono">{toDTG(x.d).slice(0, 8)}</span>
                    <span>
                      {x.label}
                      {x.nvk ? ' (NVK)' : ''}
                    </span>
                    <small class="countdown">{x.d > now ? fmtCountdown(x.d - now) : ''}</small>
                  </div>
                ))}
              </div>
            </Collapse>
          )}
          {squad && (
            <Collapse title={squad.name} sub={`${membersOfUnit(pkg, squad.id).length} kar.`}>
              {membersOfUnit(pkg, squad.id).map((m) => (
                <Who pkg={pkg} m={m} />
              ))}
            </Collapse>
          )}
          <Collapse title="Mano pareigos" sub={roleLabel(me.role)}>
            <ul style="margin:0;padding-left:18px">
              {(DUTIES[me.role] || DUTIES.KT).map((d) => (
                <li style="margin-bottom:4px">
                  <T text={d} />
                </li>
              ))}
            </ul>
            <small>{DUTIES_SOURCE}</small>
          </Collapse>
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
        </div>
      </main>
    </>
  );
}

// Greiti veiksmai pagal pareigas – po vieną eilutę, be perteklinės informacijos
function QuickActions({ me, pkg, s, isCp }) {
  const role = me.role;
  const squad = squadOfMember(pkg, me);
  const a = [];
  if (isCp) a.push({ href: '#/vadaviete', icon: 'flag', label: 'Vadavietė', primary: true });
  if (role === 'BV') a.push({ href: '#/sudetis', icon: 'users', label: 'Kvietimai' });
  if (role === 'BVP') {
    const { ok, total, pct } = personnelSummary(pkg);
    a.push({ href: '#/inventorius', icon: 'box', label: `Aprūpinimas ${ok}/${total} · ${pct}%` }, { href: '#/raportai/sitrep', icon: 'report', label: 'SITREP' });
  }
  if (role === 'PAR') {
    const active = (s.local.casualties || []).filter((c) => c.state !== 'evakuotas').length;
    a.push({ href: '#/medikas', icon: 'med', label: `Sužeistieji${active ? ` (${active})` : ''}`, primary: !!active }, { href: '#/raportai/medevac', icon: 'report', label: 'MEDEVAC' });
  }
  if (role === 'RYS') a.push({ href: '#/rysiai', icon: 'radio', label: 'Ryšiai' });
  if (role === 'SKV' && squad) a.push({ href: `#/sudetis/${squad.id}`, icon: 'users', label: squad.name });
  if (!['BV', 'BVP', 'PAR', 'RYS'].includes(role)) a.push({ href: '#/raportai/salute', icon: 'report', label: 'SALUTE' });
  a.push({ href: '#/zemelapis', icon: 'map', label: 'Žemėlapis' });
  return (
    <div class="quick">
      {a.map((x) => (
        <a class={`btn btn-sm ${x.primary ? 'btn-primary' : ''}`} href={x.href}>
          <Icon name={x.icon} size={16} /> {x.label}
        </a>
      ))}
    </div>
  );
}

// Vadavietė: kas lauke (5 punktų planas), žurnalas, budėjimo grafikas
import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { TopBar, SyncChip } from '../app.jsx';
import { Field, Select, Seg, Sheet, Icon, Stepper, Collapse, Empty, toast, useNow } from '../components/ui.jsx';
import { CoordField } from '../components/MapPicker.jsx';
import { meOf, can, go, editSection } from '../lib/hooks.js';
import { members, memberById, squads, membersOfUnit, unitById, roleShort } from '../lib/pkg.js';
import { allMarks } from '../lib/marks.js';
import { hhmm, toDDHHMM } from '../lib/geo.js';
import { shareText } from '../lib/sync.js';
import { OUT_TYPES, LOG_QUICK, cpData, canCp, addOut, checkOut, extendOut, returnOut, logEntry, authorName, guardNow, makeShifts, myOut } from '../lib/cp.js';

const pad = (n) => String(n).padStart(2, '0');
export const dur = (ms) => {
  const m = Math.max(0, Math.round(ms / 60e3));
  const h = Math.floor(m / 60);
  return h ? `${h} val. ${pad(m % 60)} min.` : `${m} min.`;
};
const toInput = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const nameOf = (m) => (m ? `${m.rank ? m.rank + ' ' : ''}${m.name}` : '…');
const shortName = (m) => (m ? m.name.replace(/^([A-ZĄČĘĖĮŠŲŪŽ])\.\s*/, '$1. ') : '…');

const W_DEFAULT = 'Laukti 30 min. ir bandyti ryšį (P, A, C). Neprisijungus – pranešti BV; BV sprendžia dėl paieškos maršrutu.';
const A_DEFAULT = 'Grupė: kontaktas – atsitraukti į paskutinį susitikimo tašką, pranešti SALUTE. Likusieji: parengtis, sustiprinti postus, laukti BV nurodymų.';

// ---------- išėjimo forma (5 punktų planas) ----------
function OutForm({ onClose }) {
  const s = useStore();
  const pkg = s.pkg;
  const me = meOf(s);
  const all = members(pkg);
  const routes = allMarks(s).filter((f) => f.type === 'line');
  const [f, setF] = useState({ type: 'PAT', cs: '', ids: [], extra: 0, leadId: '', dest: '', until: Date.now() + 2 * 3600e3, w: W_DEFAULT, a: A_DEFAULT, ck: 30, route: '', note: '' });
  const set = (p) => setF({ ...f, ...p });
  const toggle = (id) => set({ ids: f.ids.includes(id) ? f.ids.filter((x) => x !== id) : [...f.ids, id] });
  const n = f.ids.length + f.extra;
  const lead = f.leadId && f.ids.includes(f.leadId) ? f.leadId : f.ids.map((id) => memberById(pkg, id)).find((m) => ['SKV', 'GV', 'BV', 'BVP'].includes(m?.role))?.id || f.ids[0] || '';
  const groups = [...squads(pkg).map((u) => ({ u, list: membersOfUnit(pkg, u.id) })), { u: { id: 'hq', name: 'Vadovybė', callsign: '' }, list: all.filter((m) => m.unitId === 'hq') }].filter((g) => g.list.length);
  const save = () => {
    if (!n) return toast('Pažymėk, kas eina');
    if (!f.dest.trim()) return toast('G – kur eina?');
    const L = memberById(pkg, lead);
    addOut({ type: f.type, cs: f.cs.trim() || L?.callsign || '', ids: f.ids, n, leadId: lead, dest: f.dest.trim(), until: f.until, w: f.w.trim(), a: f.a.trim(), ck: f.ck, route: f.route, note: f.note.trim() });
    toast('Išėjimas užfiksuotas');
    onClose();
  };
  return (
    <Sheet title="Išeina iš pozicijos" onClose={onClose}>
      <div class="stack">
        <div class="chips-row" style="flex-wrap:wrap">
          {Object.entries(OUT_TYPES).map(([k, l]) => (
            <button class={`chip ${f.type === k ? 'accent' : ''}`} onClick={() => set({ type: k })}>
              {l}
            </button>
          ))}
        </div>

        <div class="card tight">
          <div class="row between">
            <b>O – Kas eina</b>
            <span class="chip accent">{n} kar.</span>
          </div>
          {groups.map(({ u, list }) => {
            const on = list.every((m) => f.ids.includes(m.id));
            return (
              <div style="margin-top:8px">
                <button
                  class="btn-sm btn-ghost"
                  style="padding-left:0"
                  onClick={() => set({ ids: on ? f.ids.filter((id) => !list.some((m) => m.id === id)) : [...new Set([...f.ids, ...list.map((m) => m.id)])], cs: !on && !f.cs && u.callsign ? u.callsign : f.cs })}
                >
                  <span class={`dot ${on ? 'ok' : ''}`} /> {u.name} – {on ? 'visi' : 'visas'}
                </button>
                <div class="pick-grid">
                  {list.map((m) => (
                    <label class={`pick ${f.ids.includes(m.id) ? 'on' : ''}`}>
                      <input type="checkbox" checked={f.ids.includes(m.id)} onChange={() => toggle(m.id)} />
                      <span>
                        {shortName(m)} <small>{roleShort(m.role)}</small>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
          <div class="row between" style="margin-top:10px">
            <small>Kiti (ne iš sąrašo)</small>
            <Stepper value={f.extra} onChange={(v) => set({ extra: v })} />
          </div>
        </div>

        <div class="grid2">
          <Field label="Šaukinys" value={f.cs} onInput={(v) => set({ cs: v.toUpperCase() })} placeholder={memberById(pkg, lead)?.callsign || 'S1'} mono />
          <Select label="Vadas" value={lead} onChange={(v) => set({ leadId: v })} options={f.ids.length ? f.ids.map((id) => ({ value: id, label: shortName(memberById(pkg, id)) })) : [{ value: '', label: '–' }]} />
        </div>

        <CoordField label="G – Kur eina" value={f.dest} onInput={(v) => set({ dest: v })} pickTitle="Kur eina" hint="Vieta, ženklas ar maršrutas: OBJ A, SP1, 809 305…" />
        {routes.length > 0 && <Select label="Maršrutas (iš žemėlapio)" value={f.route} onChange={(v) => set({ route: v })} options={[{ value: '', label: '–' }, ...routes.map((r) => ({ value: r.name, label: r.name }))]} />}

        <div class="field">
          <span>
            T – Grįš iki <b class="mono">{hhmm(f.until)}</b> <small>(po {dur(f.until - Date.now())})</small>
          </span>
          <div class="chips-row">
            {[30, 60, 90, 120, 180, 240, 360].map((m) => (
              <button class="chip" onClick={() => set({ until: Date.now() + m * 60e3 })}>
                +{m < 60 ? m + ' min' : m / 60 + ' val'}
              </button>
            ))}
          </div>
          <input type="datetime-local" value={toInput(f.until)} onInput={(e) => e.currentTarget.value && set({ until: new Date(e.currentTarget.value).getTime() })} />
        </div>

        <Field label="W – Jei negrįžta laiku" multiline rows={2} value={f.w} onInput={(v) => set({ w: v })} />
        <Field label="A – Veiksmai susidūrus su priešu (grupė ir likusieji)" multiline rows={2} value={f.a} onInput={(v) => set({ a: v })} />

        <div class="field">
          Ryšio patikra
          <Seg value={f.ck} onChange={(v) => set({ ck: v })} options={[{ value: 0, label: 'Ne' }, { value: 15, label: '15 min' }, { value: 30, label: '30 min' }, { value: 60, label: '1 val' }]} />
        </div>
        <Field label="Pastaba" value={f.note} onInput={(v) => set({ note: v })} placeholder="Ginkluotė, ryšio priemonės, slaptažodis grįžtant…" />
        <button class="btn-primary" onClick={save}>
          <Icon name="check" /> Išėjo dabar
        </button>
        <small>Įrašas matomas visiems būrio telefonuose po sinchronizacijos. {me ? `Fiksuoja: ${me.callsign || me.name}` : ''}</small>
      </div>
    </Sheet>
  );
}

function ReturnSheet({ o, onClose }) {
  const [n, setN] = useState(o.n);
  const [note, setNote] = useState('');
  return (
    <Sheet title={`${o.cs || OUT_TYPES[o.type]} grįžo`} onClose={onClose}>
      <div class="stack">
        <div class="row between">
          <b>Grįžo karių</b>
          <Stepper value={n} onChange={setN} />
        </div>
        {n < o.n && <div class="banner bad">Trūksta {o.n - n} – nedelsiant pranešk BV!</div>}
        <Field label="Pastaba (ką matė, sužeisti, šaudmenys)" multiline rows={2} value={note} onInput={setNote} />
        <button
          class="btn-primary"
          onClick={() => {
            returnOut(o, n, note.trim());
            toast('Grįžimas užfiksuotas');
            onClose();
          }}
        >
          <Icon name="check" /> Patvirtinti ({n}/{o.n})
        </button>
      </div>
    </Sheet>
  );
}

export function OutCard({ o, pkg, editable, now, compact }) {
  const [open, setOpen] = useState(false);
  const [ret, setRet] = useState(false);
  const cls = o.ret ? '' : o.late ? 'bad' : o.ckLate ? 'warn' : '';
  const lead = memberById(pkg, o.leadId);
  return (
    <div class={`card tight out-card ${cls}`}>
      <div class="row between">
        <div class="grow">
          <div style="font-weight:800">
            {o.cs || '—'} <small style="font-weight:600">· {OUT_TYPES[o.type]} · {o.n} kar.</small>
          </div>
          <small>→ {o.dest}</small>
        </div>
        {o.ret ? (
          <span class={`chip ${o.ret.n < o.n ? 'bad' : 'ok'}`}>
            Grįžo {hhmm(o.ret.at)} · {o.ret.n}/{o.n}
          </span>
        ) : o.late ? (
          <span class="chip bad">VĖLUOJA {dur(o.late)}</span>
        ) : (
          <span class="chip">liko {dur(o.until - now)}</span>
        )}
      </div>
      {!o.ret && (
        <small class="mono" style="display:block;margin-top:4px">
          Išėjo {hhmm(o.at)} · grįš iki {hhmm(o.until)} · ryšys prieš {dur(now - o.last)}
          {o.ck ? ` (kas ${o.ck})` : ''}
          {o.ckLate ? <b style="color:var(--warn)"> – laikas patikrai!</b> : ''}
        </small>
      )}
      {!o.ret && editable && !compact && (
        <div class="btn-row" style="margin-top:8px">
          <button class="btn-sm" onClick={() => (checkOut(o), toast('Ryšys pažymėtas'))}>
            <Icon name="radio" size={16} /> Ryšys
          </button>
          <button class="btn-sm" onClick={() => (extendOut(o, Math.max(o.until, now) + 30 * 60e3), toast('Pratęsta 30 min.'))}>
            +30 min
          </button>
          <button class="btn-sm btn-primary" onClick={() => setRet(true)}>
            <Icon name="check" size={16} /> Grįžo
          </button>
        </div>
      )}
      {!compact && (
        <button class="btn-sm btn-ghost" style="margin-top:4px;padding-left:0" onClick={() => setOpen(!open)}>
          {open ? '▾' : '▸'} 5 punktų planas
        </button>
      )}
      {open && (
        <dl class="kv gotwa">
          <dt>G – kur</dt>
          <dd>
            {o.dest}
            {o.route ? ` · maršrutas ${o.route}` : ''}
          </dd>
          <dt>O – kas</dt>
          <dd>
            {lead ? `Vadas ${nameOf(lead)}. ` : ''}
            {(o.ids || []).map((id) => shortName(memberById(pkg, id))).join(', ')}
            {o.n > (o.ids || []).length ? ` + ${o.n - (o.ids || []).length}` : ''}
          </dd>
          <dt>T – iki</dt>
          <dd class="mono">{toDDHHMM(new Date(o.until))}</dd>
          <dt>W – jei negrįžta</dt>
          <dd>{o.w || '–'}</dd>
          <dt>A – kontaktas</dt>
          <dd>{o.a || '–'}</dd>
          {o.note && (
            <>
              <dt>Pastaba</dt>
              <dd>{o.note}</dd>
            </>
          )}
          <dt>Fiksavo</dt>
          <dd>
            {authorName(pkg, o.by)} · ryšio patikrų {o.cks}
          </dd>
        </dl>
      )}
      {ret && <ReturnSheet o={o} onClose={() => setRet(false)} />}
    </div>
  );
}

function OutTab({ pkg, cp, editable, now }) {
  const [form, setForm] = useState(false);
  const out = cp.active.reduce((a, o) => a + o.n, 0);
  const today = cp.back.filter((o) => now - o.ret.at < 24 * 3600e3);
  return (
    <div class="stack">
      <div class="grid2">
        <div class="card tight">
          <div class="kicker">Lauke</div>
          <div class="big">
            {cp.active.length} gr. · {out} kar.
          </div>
        </div>
        <div class={`card tight ${cp.active.some((o) => o.late) ? 'bad-card' : ''}`}>
          <div class="kicker">Vėluoja</div>
          <div class="big">{cp.active.filter((o) => o.late).length}</div>
        </div>
      </div>
      {editable && (
        <button class="btn-primary" onClick={() => setForm(true)}>
          <Icon name="plus" /> Išeina (5 punktų planas)
        </button>
      )}
      {cp.active.map((o) => (
        <OutCard o={o} pkg={pkg} editable={editable} now={now} />
      ))}
      {!cp.active.length && <Empty>Visi pozicijoje.</Empty>}
      {today.length > 0 && (
        <Collapse title="Grįžę per 24 val." sub={`${today.length}`}>
          <div class="stack tight">
            {today.map((o) => (
              <OutCard o={o} pkg={pkg} now={now} />
            ))}
          </div>
        </Collapse>
      )}
      {form && <OutForm onClose={() => setForm(false)} />}
    </div>
  );
}

// ---------- žurnalas ----------
const EV_CLS = { out: 'accent', ret: 'ok', ck: 'muted', ext: 'warn', log: '' };

export function logText(pkg, ev) {
  return [...ev]
    .reverse()
    .map((e) => `${toDDHHMM(new Date(e.at))} ${authorName(pkg, e.by)}: ${e.text}`)
    .join('\n');
}

function LogTab({ pkg, cp, editable }) {
  const [t, setT] = useState('');
  const [filter, setFilter] = useState('all');
  const list = cp.ev.filter((e) => filter === 'all' || (filter === 'out' ? ['out', 'ret', 'ext', 'ck'].includes(e.t) : e.t === 'log'));
  const days = [];
  for (const e of list) {
    const d = new Date(e.at).toDateString();
    if (!days.length || days[days.length - 1].d !== d) days.push({ d, at: e.at, list: [] });
    days[days.length - 1].list.push(e);
  }
  const save = () => {
    if (!t.trim()) return;
    logEntry(t.trim());
    setT('');
    toast('Įrašyta');
  };
  return (
    <div class="stack">
      {editable && (
        <div class="card tight stack tight">
          <div class="chips-row">
            {LOG_QUICK.map((q) => (
              <button class="chip" onClick={() => setT(t ? t + ' ' + q : q + ': ')}>
                {q}
              </button>
            ))}
          </div>
          <div class="row">
            <input class="grow" value={t} placeholder="Kas įvyko…" onInput={(e) => setT(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && save()} aria-label="Žurnalo įrašas" />
            <button class="btn-primary" onClick={save} aria-label="Įrašyti">
              <Icon name="plus" />
            </button>
          </div>
          <small>Laikas įrašomas automatiškai. Išėjimai, ryšio patikros ir grįžimai įrašomi patys.</small>
        </div>
      )}
      <div class="row between">
        <Seg value={filter} onChange={setFilter} options={[{ value: 'all', label: 'Visi' }, { value: 'out', label: 'Išėjimai' }, { value: 'log', label: 'Įrašai' }]} />
        <button class="icon-btn" aria-label="Siųsti žurnalą" onClick={async () => (await shareText(logText(pkg, list))) === 'copied' && toast('Nukopijuota')}>
          <Icon name="share" />
        </button>
      </div>
      {days.map((d) => (
        <div>
          <div class="section-title">{new Date(d.at).toLocaleDateString('lt-LT', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <div class="log">
            {d.list.map((e) => (
              <div class={`log-i ${EV_CLS[e.t] || ''}`}>
                <span class="mono">{hhmm(e.at)}</span>
                <span class="grow">{e.text}</span>
                <small class="mono">{authorName(pkg, e.by)}</small>
              </div>
            ))}
          </div>
        </div>
      ))}
      {!list.length && <Empty>Žurnalas tuščias.</Empty>}
    </div>
  );
}

// ---------- budėjimas ----------
function GuardGen({ pkg, cp, onClose }) {
  const all = members(pkg);
  const sq = squads(pkg);
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  const [g, setG] = useState({ from: start.getTime(), len: 60, count: 8, per: 2, units: sq.map((u) => u.id), post: '' });
  const set = (p) => setG({ ...g, ...p });
  const outIds = new Set(cp.active.flatMap((o) => o.ids || []));
  const pool = g.units.flatMap((uid) => membersOfUnit(pkg, uid)).filter((m) => !['SKV'].includes(m.role) && !outIds.has(m.id)).map((m) => m.id);
  // kad nebūtų vieno skyriaus iš eilės: imama pakaitomis iš skyrių
  const byUnit = g.units.map((uid) => pool.filter((id) => membersOfUnit(pkg, uid).some((m) => m.id === id)));
  const mixed = [];
  for (let i = 0; byUnit.some((l) => l.length > i); i++) for (const l of byUnit) if (l[i]) mixed.push(l[i]);
  const shifts = makeShifts({ from: g.from, len: g.len, count: g.count, per: g.per, pool: mixed }).map((x) => ({ ...x, post: g.post.trim() }));
  return (
    <Sheet title="Sudaryti budėjimo grafiką" onClose={onClose}>
      <div class="stack">
        <div class="field">
          Pradžia
          <input type="datetime-local" value={toInput(g.from)} onInput={(e) => e.currentTarget.value && set({ from: new Date(e.currentTarget.value).getTime() })} />
        </div>
        <div class="field">
          Pamaina
          <Seg value={g.len} onChange={(v) => set({ len: v })} options={[30, 60, 90, 120].map((v) => ({ value: v, label: v < 60 ? v + ' min' : v / 60 + ' val' }))} />
        </div>
        <div class="grid2">
          <div class="field">
            Pamainų
            <Stepper value={g.count} min={1} onChange={(v) => set({ count: v })} />
          </div>
          <div class="field">
            Po kiek žmonių
            <Stepper value={g.per} min={1} onChange={(v) => set({ per: v })} />
          </div>
        </div>
        <div class="field">
          Iš kurių skyrių
          <div class="chips-row" style="flex-wrap:wrap">
            {sq.map((u) => (
              <button class={`chip ${g.units.includes(u.id) ? 'accent' : ''}`} onClick={() => set({ units: g.units.includes(u.id) ? g.units.filter((x) => x !== u.id) : [...g.units, u.id] })}>
                {u.name}
              </button>
            ))}
          </div>
          <small>Skyrių vadai ir šiuo metu išėję į grafiką neįtraukiami. Žmonių: {pool.length}.</small>
        </div>
        <Field label="Postas" value={g.post} onInput={(v) => set({ post: v })} placeholder="pvz. SP1, įėjimas į poziciją" />
        <div class="card tight">
          <div class="kicker" style="margin-bottom:6px">Peržiūra</div>
          {shifts.map((x) => (
            <div class="row" style="padding:3px 0">
              <span class="mono">
                {hhmm(x.from)}–{hhmm(x.to)}
              </span>
              <small class="grow">{x.ids.map((id) => shortName(memberById(pkg, id))).join(', ') || '–'}</small>
            </div>
          ))}
        </div>
        <button
          class="btn-primary"
          disabled={!pool.length}
          onClick={() => {
            editSection('guard', (d) => {
              const old = (d?.shifts || []).filter((x) => x.to <= g.from && x.to > Date.now() - 86400e3);
              return { ...(d || {}), shifts: [...old, ...shifts] };
            });
            toast('Grafikas išsaugotas');
            onClose();
          }}
        >
          <Icon name="check" /> Išsaugoti (pakeis vėlesnes pamainas)
        </button>
      </div>
    </Sheet>
  );
}

function ShiftEdit({ pkg, x, onClose }) {
  const [ids, setIds] = useState(x.ids || []);
  const all = members(pkg);
  return (
    <Sheet title={`Pamaina ${hhmm(x.from)}–${hhmm(x.to)}`} onClose={onClose}>
      <div class="stack">
        <div class="pick-grid">
          {all.map((m) => (
            <label class={`pick ${ids.includes(m.id) ? 'on' : ''}`}>
              <input type="checkbox" checked={ids.includes(m.id)} onChange={() => setIds(ids.includes(m.id) ? ids.filter((i) => i !== m.id) : [...ids, m.id])} />
              <span>
                {shortName(m)} <small>{unitById(pkg, m.unitId)?.callsign || roleShort(m.role)}</small>
              </span>
            </label>
          ))}
        </div>
        <div class="btn-row">
          <button
            class="btn-danger"
            onClick={() => {
              editSection('guard', (d) => ({ ...d, shifts: d.shifts.filter((s) => s.id !== x.id) }));
              onClose();
            }}
          >
            <Icon name="trash" /> Pašalinti
          </button>
          <button
            class="btn-primary"
            onClick={() => {
              editSection('guard', (d) => ({ ...d, shifts: d.shifts.map((s) => (s.id === x.id ? { ...s, ids } : s)) }));
              onClose();
            }}
          >
            Išsaugoti
          </button>
        </div>
      </div>
    </Sheet>
  );
}

function GuardTab({ pkg, cp, me, now }) {
  const editable = can('guard');
  const [gen, setGen] = useState(false);
  const [edit, setEdit] = useState(null);
  const { shifts, cur, next } = guardNow(pkg, now);
  const upcoming = shifts.filter((x) => x.to > now - 3600e3);
  const names = (x) => x.ids.map((id) => shortName(memberById(pkg, id))).join(', ') || '–';
  return (
    <div class="stack">
      <div class="card tight accent">
        <div class="kicker">Dabar budi</div>
        {cur.length ? (
          cur.map((x) => (
            <div>
              <div style="font-weight:800;font-size:18px">{names(x)}</div>
              <small>
                iki {hhmm(x.to)} ({dur(x.to - now)}){x.post ? ' · ' + x.post : ''}
              </small>
            </div>
          ))
        ) : (
          <div class="muted">Niekas – grafiko šiam laikui nėra.</div>
        )}
        {next && (
          <small style="display:block;margin-top:6px">
            Toliau {hhmm(next.from)}: <b>{names(next)}</b> – pažadinti iš anksto.
          </small>
        )}
      </div>
      {editable && (
        <button class="btn-primary" onClick={() => setGen(true)}>
          <Icon name="list" /> Sudaryti grafiką
        </button>
      )}
      {upcoming.length > 0 && (
        <div class="list">
          {upcoming.map((x) => {
            const isNow = x.from <= now && now < x.to;
            const mine = me && x.ids.includes(me.id);
            const Tag = editable ? 'button' : 'div';
            return (
              <Tag class={`li shift ${isNow ? 'now' : ''} ${mine ? 'mine' : ''} ${x.to <= now ? 'past' : ''}`} onClick={editable ? () => setEdit(x) : undefined}>
                <span class="mono" style="font-weight:800">
                  {hhmm(x.from)}–{hhmm(x.to)}
                </span>
                <div class="grow">
                  <div>{names(x)}</div>
                  {x.post && <small>{x.post}</small>}
                </div>
                {isNow && <span class="chip accent">DABAR</span>}
                {mine && !isNow && <span class="chip">Tu</span>}
              </Tag>
            );
          })}
        </div>
      )}
      {!upcoming.length && <Empty>Budėjimo grafiko nėra.{editable ? ' Sudaryk – kiekvienas matys savo laiką pradžios ekrane.' : ''}</Empty>}
      {gen && <GuardGen pkg={pkg} cp={cp} onClose={() => setGen(false)} />}
      {edit && <ShiftEdit pkg={pkg} x={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

const TABS = [
  { value: '', label: 'Lauke' },
  { value: 'zurnalas', label: 'Žurnalas' },
  { value: 'budejimas', label: 'Budėjimas' }
];

export function Cp({ tab = '' }) {
  const s = useStore();
  const now = useNow(20000).getTime();
  const pkg = s.pkg;
  const me = meOf(s);
  const cp = cpData(pkg, now);
  const editable = canCp(s);
  const mine = me && myOut(cp, me.id);
  return (
    <>
      <TopBar title="Vadavietė" sub={editable ? 'Kas lauke, žurnalas, budėjimas' : 'Peržiūra'} back="/" right={<SyncChip />} />
      <main class="page stack">
        <Seg value={tab} onChange={(v) => go('/vadaviete' + (v ? '/' + v : ''))} options={TABS.map((t) => (t.value === '' && cp.active.length ? { ...t, label: `Lauke (${cp.active.length})` } : t))} />
        {mine && tab === '' && <div class="banner">Tu esi grupėje {mine.cs || OUT_TYPES[mine.type]} – grįžti iki {hhmm(mine.until)}.</div>}
        {tab === 'zurnalas' ? <LogTab pkg={pkg} cp={cp} editable={editable} /> : tab === 'budejimas' ? <GuardTab pkg={pkg} cp={cp} me={me} now={now} /> : <OutTab pkg={pkg} cp={cp} editable={editable} now={now} />}
        {!editable && <small>Įrašus veda BV, BVP, ryšininkas, skyrių ir grandžių vadai.</small>}
      </main>
    </>
  );
}

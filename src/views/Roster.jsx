import { useState } from 'preact/hooks';
import { useStore, updatePkg, getState } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Select, Sheet, Icon, QR, toast } from '../components/ui.jsx';
import { meOf, editSection, viewAs } from '../lib/hooks.js';
import { units, unitById, squads, teamsOf, membersOfUnit, members, roleShort, roleLabel, canEdit, sectionUnitId, addMember, moveMember, removeMember, statusOf } from '../lib/pkg.js';
import { ROLES, ROLE_ORDER, PERSONNEL_STATUS } from '../lib/templates.js';
import { inviteLink, shareText, copyText } from '../lib/sync.js';
import { randomId } from '../lib/crypto.js';

function MemberRow({ pkg, m, onOpen, isMe }) {
  return (
    <button class="li" onClick={() => onOpen(m)}>
      <span class="role-badge">{roleShort(m.role)}</span>
      <div class="grow">
        <div style="font-weight:600">
          {m.rank ? m.rank + ' ' : ''}
          {m.name}
          {isMe && <span class="chip" style="margin-left:6px">aš</span>}
        </div>
        <small>
          {unitById(pkg, m.unitId)?.kind === 'team' ? unitById(pkg, m.unitId).name.replace(/^.*?(\w+ grandis)$/, '$1') + ' · ' : ''}
          {roleLabel(m.role)}
          {m.callsign ? ' · ' + m.callsign : ''}
        </small>
      </div>
      {statusOf(pkg, m.id) !== 'OK' && <span class="chip bad">{statusOf(pkg, m.id)}</span>}
      <span class="chev">
        <Icon name="chev" size={16} />
      </span>
    </button>
  );
}

function unitOptions(pkg, allowed) {
  return units(pkg)
    .filter((u) => !allowed || allowed.includes(sectionUnitId(pkg, u.id)))
    .map((u) => ({ value: u.id, label: (u.kind === 'team' ? '   ↳ ' : '') + u.name }));
}

export function Invite({ m, onClose }) {
  const s = getState();
  const editorRole = ROLES[m?.role]?.editor && m?.role !== 'BV';
  const [withToken, setWithToken] = useState(false);
  const link = inviteLink({ memberId: m?.id, withToken });
  return (
    <Sheet title={m ? `Kvietimas: ${m.name}` : 'Bendras kvietimas'} onClose={onClose}>
      <div class="stack">
        {!s.updateUrl && <div class="banner warn">Skelbimas internetu dar nenustatytas – karys po nuorodos turės dar importuoti paketo failą. Nustatyk „Sinchronizacija“.</div>}
        {m ? (
          <p class="muted" style="margin:0">
            Atidaręs nuorodą {m.name} gaus rolę <b>{roleLabel(m.role)}</b>. Nuorodoje yra būrio raktas – siųsk tik per Signal arba rodyk QR.
          </p>
        ) : (
          <p class="muted" style="margin:0">Atidaręs nuorodą karys pats pasirinks save iš sąrašo.</p>
        )}
        {editorRole && s.gh.token && (
          <label class="check">
            <input type="checkbox" checked={withToken} onChange={(e) => setWithToken(e.currentTarget.checked)} />
            <span>Suteikti teisę skelbti pakeitimus internetu ({m.role === 'SKV' ? 'savo skyrių' : m.role === 'BVP' ? 'inventorių, pranešimus' : 'ryšius'})</span>
          </label>
        )}
        <QR text={link} />
        <div class="btn-row">
          <button class="btn-primary" onClick={async () => (await shareText(link, 'BŪRYS kvietimas')) === 'copied' && toast('Nuoroda nukopijuota')}>
            <Icon name="share" /> Siųsti
          </button>
          <button onClick={async () => (await copyText(link), toast('Nuoroda nukopijuota'))}>
            <Icon name="copy" /> Kopijuoti
          </button>
        </div>
      </div>
    </Sheet>
  );
}

function MemberSheet({ pkg, m, me, onClose }) {
  const editable = canEdit(pkg, me, 'members:' + sectionUnitId(pkg, m.unitId));
  const isBV = me?.role === 'BV';
  const allowedUnits = isBV ? null : [sectionUnitId(pkg, me?.unitId)];
  const [f, setF] = useState({ ...m });
  const [invite, setInvite] = useState(false);
  const roleOpts = ROLE_ORDER.filter((r) => isBV || !['BV', 'BVP', 'RYS', 'PAR', 'SKV'].includes(r) || r === m.role).map((r) => ({ value: r, label: `${ROLES[r].short} – ${ROLES[r].label}` }));
  const save = () => {
    updatePkg((p) => moveMember(p, m.id, { name: f.name.trim(), rank: f.rank.trim(), role: f.role, unitId: f.unitId, callsign: f.callsign.trim() }, getState().meId));
    toast('Išsaugota');
    onClose();
  };
  if (invite) return <Invite m={m} onClose={() => setInvite(false)} />;
  return (
    <Sheet title={`${m.rank ? m.rank + ' ' : ''}${m.name}`} onClose={onClose}>
      {editable ? (
        <div class="stack">
          <div class="grid2">
            <Field label="Laipsnis" value={f.rank} onInput={(v) => setF({ ...f, rank: v })} />
            <Field label="Šaukinys" value={f.callsign} onInput={(v) => setF({ ...f, callsign: v })} mono />
          </div>
          <Field label="Vardas, pavardė" value={f.name} onInput={(v) => setF({ ...f, name: v })} />
          <Select label="Rolė" value={f.role} onChange={(v) => setF({ ...f, role: v })} options={roleOpts} />
          <Select label="Padalinys" value={f.unitId} onChange={(v) => setF({ ...f, unitId: v })} options={unitOptions(pkg, allowedUnits)} />
          <div class="btn-row">
            <button class="btn-primary" onClick={save}>
              Išsaugoti
            </button>
            <button onClick={() => setInvite(true)}>
              <Icon name="qr" /> Kvietimas
            </button>
          </div>
          {isBV && m.id !== me?.id && (
            <button
              class="btn-sm btn-ghost"
              onClick={() => {
                viewAs(m.id);
                onClose();
                location.hash = '#/';
              }}
            >
              Žiūrėti jo akimis (testui)
            </button>
          )}
          {m.id !== me?.id && (
            <button
              class="btn-danger btn-sm"
              onClick={() => {
                if (!confirm(`Pašalinti ${m.name} iš būrio?`)) return;
                updatePkg((p) => removeMember(p, m.id, getState().meId));
                onClose();
              }}
            >
              <Icon name="trash" size={16} /> Pašalinti iš būrio
            </button>
          )}
        </div>
      ) : (
        <div class="stack">
          <dl class="kv">
            <dt>Rolė</dt>
            <dd>{roleLabel(m.role)}</dd>
            <dt>Padalinys</dt>
            <dd>{unitById(pkg, m.unitId)?.name}</dd>
            <dt>Šaukinys</dt>
            <dd class="mono">{m.callsign || '–'}</dd>
            <dt>Statusas</dt>
            <dd>{PERSONNEL_STATUS[statusOf(pkg, m.id)]?.label}</dd>
          </dl>
        </div>
      )}
    </Sheet>
  );
}

function AddMembers({ pkg, me, unitId, onClose }) {
  const isBV = me?.role === 'BV';
  const allowed = isBV ? null : [sectionUnitId(pkg, me?.unitId)];
  const [unit, setUnit] = useState(unitId || (allowed ? allowed[0] : 's1'));
  const [role, setRole] = useState('S');
  const [text, setText] = useState('');
  const add = () => {
    const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    updatePkg((p) => {
      let q = p;
      for (const line of lines) {
        const mm = line.match(/^((?:kar\.|eil\.|grand\.|j\.\s?srž\.|srž\.|vyr\.\s?srž\.|ltn\.|j\.\s?ltn\.|kpt\.|kad\.)\s*)?(.*)$/i);
        q = addMember(q, { name: mm[2].trim(), rank: (mm[1] || '').trim(), role, unitId: unit }, getState().meId);
      }
      return q;
    });
    toast(`Pridėta: ${lines.length}`);
    onClose();
  };
  return (
    <Sheet title="Pridėti karius" onClose={onClose}>
      <div class="stack">
        <Select label="Padalinys" value={unit} onChange={setUnit} options={unitOptions(pkg, allowed)} />
        <Select label="Rolė (visiems)" value={role} onChange={setRole} options={ROLE_ORDER.filter((r) => isBV || !['BV', 'BVP', 'RYS', 'PAR', 'SKV'].includes(r)).map((r) => ({ value: r, label: `${ROLES[r].short} – ${ROLES[r].label}` }))} />
        <Field label="Vardai (po vieną eilutėje)" multiline rows={6} value={text} onInput={setText} placeholder={'kar. J. Jonaitis\nkar. P. Petraitis'} hint="Laipsnį galima rašyti prieš vardą. Roles ir grandis vėliau pataisysi paspaudęs ant kario." />
        <button class="btn-primary" onClick={add}>
          Pridėti
        </button>
      </div>
    </Sheet>
  );
}

function UnitsEditor({ pkg, onClose }) {
  const list = units(pkg);
  const set = (fn) => editSection('units', (d) => (fn(d), d));
  return (
    <Sheet title="Padaliniai" onClose={onClose}>
      <div class="stack tight">
        {list.map((u, i) => (
          <div class="row">
            <input style={u.kind === 'team' ? 'margin-left:18px' : ''} value={u.name} onInput={(e) => set((d) => (d[i].name = e.currentTarget.value))} />
            <input class="mono" style="max-width:90px" placeholder="šaukinys" value={u.callsign} onInput={(e) => set((d) => (d[i].callsign = e.currentTarget.value))} />
          </div>
        ))}
        <button
          class="btn-sm"
          onClick={() => {
            const n = list.filter((u) => u.kind === 'squad').length + 1;
            const id = 's' + randomId(3);
            set((d) => {
              d.push({ id, name: `${n} skyrius`, kind: 'squad', parentId: null, callsign: `S${n}` });
              d.push({ id: id + 'a', name: `${n} sk. A grandis`, kind: 'team', parentId: id, callsign: `S${n}A` });
              d.push({ id: id + 'b', name: `${n} sk. B grandis`, kind: 'team', parentId: id, callsign: `S${n}B` });
            });
            editSection('members:' + id, () => []);
          }}
        >
          <Icon name="plus" size={16} /> Pridėti skyrių
        </button>
        <small>Skyrius šalinti galima tik kai jame nėra karių (perkelk juos).</small>
      </div>
    </Sheet>
  );
}

export function Roster({ focus }) {
  const s = useStore();
  const pkg = s.pkg;
  const me = meOf(s);
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(null);
  const [general, setGeneral] = useState(false);
  const [editUnits, setEditUnits] = useState(false);
  const isBV = me?.role === 'BV';
  const all = members(pkg);
  const groups = [{ u: unitById(pkg, 'hq') }, ...squads(pkg).map((u) => ({ u }))].filter((g) => g.u && (!focus || g.u.id === focus));

  return (
    <>
      <TopBar
        title={focus ? unitById(pkg, focus)?.name || 'Sudėtis' : 'Būrio sudėtis'}
        sub={`${all.length} kar.`}
        back={focus ? '/' : '/daugiau'}
        right={
          isBV && (
            <button class="icon-btn" onClick={() => setEditUnits(true)} aria-label="Padaliniai">
              <Icon name="gear" />
            </button>
          )
        }
      />
      <main class="page">
        {isBV && !focus && (
          <div class="btn-row" style="margin-bottom:12px">
            <button class="btn-primary" onClick={() => setAdding('s1')}>
              <Icon name="plus" /> Pridėti karius
            </button>
            <button onClick={() => setGeneral(true)}>
              <Icon name="qr" /> Bendras kvietimas
            </button>
          </div>
        )}
        {groups.map(({ u }) => {
          const editable = canEdit(pkg, me, 'members:' + u.id);
          const list = membersOfUnit(pkg, u.id);
          const teams = teamsOf(pkg, u.id);
          const byTeam = (tid) => list.filter((m) => m.unitId === tid);
          const direct = list.filter((m) => m.unitId === u.id);
          return (
            <>
              <div class="section-title row between">
                <span>
                  {u.name}
                  {u.callsign ? ` · ${u.callsign}` : ''} ({list.length})
                </span>
                {editable && (
                  <button class="btn-sm" onClick={() => setAdding(u.id)}>
                    <Icon name="plus" size={14} /> Pridėti
                  </button>
                )}
              </div>
              <div class="list">
                {direct.map((m) => (
                  <MemberRow pkg={pkg} m={m} onOpen={setOpen} isMe={m.id === s.meId} />
                ))}
                {teams.map((t) =>
                  byTeam(t.id).length ? (
                    <>
                      <div style="padding:6px 14px;background:var(--surface2)">
                        <small class="kicker">{t.name}</small>
                      </div>
                      {byTeam(t.id).map((m) => (
                        <MemberRow pkg={pkg} m={m} onOpen={setOpen} isMe={m.id === s.meId} />
                      ))}
                    </>
                  ) : null
                )}
                {!list.length && (
                  <div>
                    <small>Karių nėra.</small>
                  </div>
                )}
              </div>
            </>
          );
        })}
        {!isBV && focus && canEdit(pkg, me, 'members:' + focus) && (
          <div class="banner" style="margin-top:14px">
            Pakeitimai išsaugomi tavo telefone. Kad juos pamatytų BV ir kiti, eik į <a href="#/sinchronizacija">Sinchronizacija</a> ir paskelbk arba išsiųsk BV.
          </div>
        )}
      </main>
      {open && <MemberSheet pkg={pkg} m={open} me={me} onClose={() => setOpen(null)} />}
      {adding && <AddMembers pkg={pkg} me={me} unitId={adding} onClose={() => setAdding(null)} />}
      {general && <Invite m={null} onClose={() => setGeneral(false)} />}
      {editUnits && <UnitsEditor pkg={pkg} onClose={() => setEditUnits(false)} />}
    </>
  );
}

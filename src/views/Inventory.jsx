import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Select, Seg, Icon, Stepper, Sheet, toast } from '../components/ui.jsx';
import { can, editSection } from '../lib/hooks.js';
import { members, squads, unitById, roleShort, statusOf, personnelSummary, sectionUnitId } from '../lib/pkg.js';
import { INVENTORY_CATEGORIES, PERSONNEL_STATUS, ceColor } from '../lib/templates.js';
import { randomId } from '../lib/crypto.js';
import { shareText } from '../lib/sync.js';

const COLORS = ['ŽALIA', 'GELTONA', 'RAUDONA', 'JUODA'];
const colorCls = (c) => (c === 'ŽALIA' ? 'ok' : c === 'GELTONA' ? 'warn' : 'bad');

function ItemSheet({ item, holders, editable, onClose }) {
  const [f, setF] = useState({ ...item });
  const save = () => {
    editSection('inventory', (d) => {
      const i = d.items.findIndex((x) => x.id === item.id);
      if (i >= 0) d.items[i] = f;
      else d.items.push(f);
      return d;
    });
    onClose();
  };
  const issued = Object.values(f.issued || {}).reduce((a, b) => a + (+b || 0), 0);
  return (
    <Sheet title={item.name || 'Naujas daiktas'} onClose={onClose}>
      <div class="stack">
        <Field label="Pavadinimas" value={f.name} onInput={(v) => setF({ ...f, name: v })} disabled={!editable} />
        <div class="grid2">
          <Select label="Klasė" value={f.cat} onChange={(v) => setF({ ...f, cat: v })} options={Object.entries(INVENTORY_CATEGORIES).map(([value, label]) => ({ value, label }))} />
          <Field label="Matas" value={f.unit} onInput={(v) => setF({ ...f, unit: v })} placeholder="vnt, l" disabled={!editable} />
        </div>
        <div class="row between">
          <b>Iš viso būryje</b>
          <Stepper value={f.total} onChange={(v) => setF({ ...f, total: v })} />
        </div>
        <div class="kicker">Išduota</div>
        {holders.map((h) => (
          <div class="row between">
            <span>{h.name}</span>
            <Stepper value={f.issued?.[h.id] || 0} onChange={(v) => setF({ ...f, issued: { ...f.issued, [h.id]: v } })} />
          </div>
        ))}
        <div class={`banner ${f.total - issued < 0 ? 'bad' : ''}`}>
          Rezerve pas BVP: <b>{f.total - issued} {f.unit}</b>
        </div>
        <Field label="Pastaba" value={f.note || ''} onInput={(v) => setF({ ...f, note: v })} />
        {editable && (
          <div class="btn-row">
            <button class="btn-primary" onClick={save}>
              Išsaugoti
            </button>
            {item.id && item.name && (
              <button
                class="btn-danger"
                onClick={() => {
                  if (!confirm('Pašalinti?')) return;
                  editSection('inventory', (d) => ({ ...d, items: d.items.filter((x) => x.id !== item.id) }));
                  onClose();
                }}
              >
                Pašalinti
              </button>
            )}
          </div>
        )}
      </div>
    </Sheet>
  );
}

export function Inventory() {
  const s = useStore();
  const pkg = s.pkg;
  const inv = pkg.sections.inventory.data;
  const editable = can('inventory', s);
  const [tab, setTab] = useState('pers');
  const [open, setOpen] = useState(null);
  const holders = [{ id: 'hq', name: 'Vadovybė' }, ...squads(pkg).map((u) => ({ id: u.id, name: u.name }))];
  const sum = personnelSummary(pkg);

  const setStatus = (mid, st) => editSection('inventory', (d) => ({ ...d, status: { ...(d.status || {}), [mid]: st } }));
  const setAmmo = (uid, c) => editSection('inventory', (d) => ({ ...d, ammo: { ...(d.ammo || {}), [uid]: c } }));

  const lace = () => {
    const lines = [`Personalas: ${sum.ok}/${sum.total} (${sum.pct}%) – ${ceColor(sum.pct)}`];
    for (const m of members(pkg)) {
      const st = statusOf(pkg, m.id);
      if (st !== 'OK' && st !== 'OUT') lines.push(`– ${m.name} (${unitById(pkg, m.unitId)?.name}): ${st}`);
    }
    lines.push('Amunicija: ' + holders.map((h) => `${h.name} ${inv.ammo?.[h.id] || 'ŽALIA'}`).join(', '));
    for (const it of inv.items) {
      const iss = Object.values(it.issued || {}).reduce((a, b) => a + (+b || 0), 0);
      if (it.total) lines.push(`${it.name}: ${it.total} ${it.unit} (rezerve ${it.total - iss})`);
    }
    return lines.join('\n');
  };

  return (
    <>
      <TopBar title="Aprūpinimas" sub="BVP – personalas, šaudmenys, daiktai" back="/daugiau" />
      <main class="page">
        <div class="card accent">
          <div class="row between">
            <div>
              <div class="kicker">Kovinė galia (personalas)</div>
              <div class="big">
                {sum.ok}/{sum.total} · {sum.pct}%
              </div>
            </div>
            <span class={`chip ${colorCls(ceColor(sum.pct))}`}>{ceColor(sum.pct)}</span>
          </div>
        </div>
        <div style="margin:12px 0">
          <Seg value={tab} onChange={setTab} options={[{ value: 'pers', label: 'Personalas' }, { value: 'ammo', label: 'Šaudmenys' }, { value: 'items', label: 'Daiktai' }]} />
        </div>

        {tab === 'pers' && (
          <div class="stack">
            {!editable && <div class="banner">Statusus keičia BVP.</div>}
            {holders.map((h) => {
              const list = members(pkg).filter((m) => sectionUnitId(pkg, m.unitId) === h.id);
              if (!list.length) return null;
              return (
                <Card title={h.name} class="tight">
                  {list.map((m) => (
                    <div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)">
                      <span class="role-badge">{roleShort(m.role)}</span>
                      <span class="grow">{m.name}</span>
                      {editable ? (
                        <select style="max-width:150px;min-height:38px;padding:4px 8px" value={statusOf(pkg, m.id)} onChange={(e) => setStatus(m.id, e.currentTarget.value)}>
                          {Object.entries(PERSONNEL_STATUS).map(([k, v]) => (
                            <option value={k}>{v.label}</option>
                          ))}
                        </select>
                      ) : (
                        <span class={`chip ${statusOf(pkg, m.id) === 'OK' ? 'ok' : 'bad'}`}>{PERSONNEL_STATUS[statusOf(pkg, m.id)].label}</span>
                      )}
                    </div>
                  ))}
                </Card>
              );
            })}
          </div>
        )}

        {tab === 'ammo' && (
          <Card title="Šaudmenų statusas" kicker="SITREP F3 / LACE">
            <div class="stack tight">
              {holders.map((h) => (
                <div class="row between">
                  <span>{h.name}</span>
                  {editable ? (
                    <select style="max-width:150px" value={inv.ammo?.[h.id] || 'ŽALIA'} onChange={(e) => setAmmo(h.id, e.currentTarget.value)}>
                      {COLORS.map((c) => (
                        <option>{c}</option>
                      ))}
                    </select>
                  ) : (
                    <span class={`chip ${colorCls(inv.ammo?.[h.id] || 'ŽALIA')}`}>{inv.ammo?.[h.id] || 'ŽALIA'}</span>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'items' && (
          <div class="stack">
            {Object.entries(INVENTORY_CATEGORIES).map(([cat, label]) => {
              const items = inv.items.filter((i) => i.cat === cat);
              if (!items.length) return null;
              return (
                <>
                  <div class="section-title">{label}</div>
                  <div class="card tight">
                    <table class="simple">
                      <tr>
                        <th>Daiktas</th>
                        <th class="num">Viso</th>
                        <th class="num">Rezerve</th>
                      </tr>
                      {items.map((it) => {
                        const iss = Object.values(it.issued || {}).reduce((a, b) => a + (+b || 0), 0);
                        return (
                          <tr onClick={() => setOpen(it)} style="cursor:pointer">
                            <td>{it.name}</td>
                            <td class="num">
                              {it.total} {it.unit}
                            </td>
                            <td class="num" style={it.total - iss < 0 ? 'color:var(--bad)' : ''}>
                              {it.total - iss}
                            </td>
                          </tr>
                        );
                      })}
                    </table>
                  </div>
                </>
              );
            })}
            {editable && (
              <button onClick={() => setOpen({ id: randomId(4), name: '', cat: 'KT', unit: 'vnt', total: 0, issued: {} })}>
                <Icon name="plus" /> Pridėti daiktą
              </button>
            )}
          </div>
        )}

        <div class="btn-row" style="margin-top:16px">
          <button onClick={async () => (await shareText(lace(), 'Aprūpinimo suvestinė')) === 'copied' && toast('Nukopijuota')}>
            <Icon name="share" /> Suvestinė tekstu
          </button>
          <a class="btn" href="#/raportai/logreq">
            LOGREQ
          </a>
        </div>
      </main>
      {open && <ItemSheet item={open} holders={holders} editable={editable} onClose={() => setOpen(null)} />}
    </>
  );
}

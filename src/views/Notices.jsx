import { useEffect, useState } from 'preact/hooks';
import { useStore, updateLocal } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Field, Select, Icon } from '../components/ui.jsx';
import { can, editSection, meOf } from '../lib/hooks.js';
import { squads, memberById, squadOfMember, roleLabel } from '../lib/pkg.js';
import { toDTG } from '../lib/geo.js';
import { randomId } from '../lib/crypto.js';
import { ROLES } from '../lib/templates.js';

export function Notices() {
  const s = useStore();
  const pkg = s.pkg;
  const me = meOf(s);
  const list = [...(pkg.sections.notices.data || [])].sort((a, b) => b.ts - a.ts);
  const editable = can('notices', s);
  const [text, setText] = useState('');
  const [to, setTo] = useState('all');
  const mine = (n) => !n.to || n.to === 'all' || n.to === squadOfMember(pkg, me)?.id || n.to === me?.unitId || n.to === me?.role || me?.role === 'BV';

  useEffect(() => {
    const ids = list.map((n) => n.id).filter((id) => !s.local.readNotices.includes(id));
    if (ids.length) updateLocal((l) => ({ ...l, readNotices: [...l.readNotices, ...ids].slice(-300) }));
  }, [list.length]);

  const toLabel = (t) => (t === 'all' || !t ? 'Visiems' : squads(pkg).find((u) => u.id === t)?.name || ROLES[t]?.label || t);

  return (
    <>
      <TopBar title="Pranešimai" sub="Visi gauna sinchronizavę" back="/daugiau" />
      <main class="page">
        {editable && (
          <div class="card stack">
            <Field label="Naujas pranešimas" multiline rows={3} value={text} onInput={setText} placeholder="pvz. 1800 – naktinis režimas, radijo tyla" />
            <Select label="Kam" value={to} onChange={setTo} options={[{ value: 'all', label: 'Visiems' }, ...squads(pkg).map((u) => ({ value: u.id, label: u.name })), ...['SKV', 'BVP', 'PAR', 'RYS', 'GV'].map((r) => ({ value: r, label: 'Visiems: ' + ROLES[r].label }))]} />
            <button
              class="btn-primary"
              disabled={!text.trim()}
              onClick={() => {
                editSection('notices', (d) => [...(d || []), { id: randomId(4), ts: Date.now(), by: s.meId, text: text.trim(), to }].slice(-100));
                setText('');
              }}
            >
              Pridėti
            </button>
            <small>Pranešimas pasieks kitus, kai paskelbsi (Sinchronizacija).</small>
          </div>
        )}
        <div class="stack tight" style="margin-top:12px">
          {list.filter(mine).map((n) => {
            const by = memberById(pkg, n.by);
            return (
              <div class="card tight">
                <div class="row between">
                  <small class="mono">{toDTG(new Date(n.ts))}</small>
                  <span class="chip">{toLabel(n.to)}</span>
                </div>
                <p class="pre" style="margin:6px 0 4px;font-weight:600">{n.text}</p>
                <div class="row between">
                  <small>{by ? `${by.name} (${roleLabel(by.role)})` : ''}</small>
                  {editable && (
                    <button class="btn-sm btn-ghost" onClick={() => editSection('notices', (d) => d.filter((x) => x.id !== n.id))}>
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {!list.length && <div class="banner center muted">Pranešimų nėra.</div>}
        </div>
      </main>
    </>
  );
}

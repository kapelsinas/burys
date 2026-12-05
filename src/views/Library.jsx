import { useMemo, useState } from 'preact/hooks';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { useStore } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Field, Icon, Sheet, toast } from '../components/ui.jsx';
import { can, editSection, go } from '../lib/hooks.js';
import { randomId } from '../lib/crypto.js';
import { DUTIES, ROLES, ROLE_ORDER } from '../lib/templates.js';
import { drillDoc } from './Eiga.jsx';
import { missionText } from './Mission.jsx';
import { newPackage, withSection, squads } from '../lib/pkg.js';
import { missionTemplate, MISSION_TYPES } from '../lib/templates.js';
import { exampleMission } from '../lib/orderExamples.js';

// Pavyzdinis įsakymas kaip bibliotekos dokumentas (tas pats tekstas, kurį BV siunčia per Signal)
function exampleDoc(type) {
  let pkg = newPackage({ name: '1 būrys', bvName: 'V. Pavardenis', bvRank: 'krn.' });
  delete pkg._bvId;
  pkg = withSection(pkg, 'mission', () => exampleMission(type, missionTemplate(type), squads(pkg).map((u) => u.id)));
  const lines = missionText(pkg).split('\n');
  const md = [`# Pavyzdinis įsakymas: ${MISSION_TYPES[type].label.toLowerCase()}`, '', '*Sugalvotas scenarijus mokymuisi. Tą patį gali įsikelti į savo misiją: Įsakymas → Redaguoti → Užpildyti pavyzdžiu.*', ''];
  lines.forEach((l, i) => {
    if (i < 2) l.trim() && md.push(`**${l}**`, '');
    else if (!l.trim()) md.push('');
    else if (/^(\d\. )?[A-ZĄČĘĖĮŠŲŪŽ ()!,]+$/.test(l) && l === l.toUpperCase()) md.push(`## ${l}`, '');
    else if (/^[a-d]\. /.test(l)) md.push(`### ${l}`, '');
    else {
      const ind = l.match(/^ */)[0].length;
      const t = l.trim().replace(/^([^:–]{2,60}): /, '**$1:** ');
      md.push(`${ind >= 4 ? '  - ' : '- '}${t}`);
    }
  });
  return md.join('\n');
}

const files = import.meta.glob('../library/*.md', { query: '?raw', import: 'default', eager: true });

const titleOf = (md) => (md.match(/^#\s+(.+)$/m)?.[1] || 'Be pavadinimo').trim();

const rolesDoc = () =>
  '# Rolės ir pareigos\n\n' +
  ROLE_ORDER.filter((r) => r !== 'KT')
    .map((r) => `## ${ROLES[r].label} (${ROLES[r].short})\n\n${DUTIES[r].map((d) => `- ${d}`).join('\n')}`)
    .join('\n\n');

export function builtinDocs() {
  const docs = Object.entries(files)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, md]) => ({ id: 'b-' + path.split('/').pop().replace('.md', ''), title: titleOf(md), md, builtin: true }));
  docs.splice(1, 0, { id: 'b-roles', title: 'Rolės ir pareigos', md: rolesDoc(), builtin: true });
  docs.splice(
    2,
    0,
    ...['gynyba', 'puolimas', 'pasala'].map((t) => {
      const md = drillDoc(t);
      return { id: 'b-eiga-' + t, title: titleOf(md), md, builtin: true };
    }),
    ...['gynyba', 'puolimas', 'pasala'].map((t) => ({ id: 'b-pavyzdys-' + t, title: `Pavyzdinis įsakymas: ${MISSION_TYPES[t].label.toLowerCase()}`, md: null, gen: () => exampleDoc(t), builtin: true }))
  );
  return docs;
}

function Md({ text }) {
  const html = useMemo(() => DOMPurify.sanitize(marked.parse(text || '', { gfm: true, breaks: false })), [text]);
  return <div class="md" dangerouslySetInnerHTML={{ __html: html }} />;
}

function DocEditor({ doc, onClose }) {
  const [f, setF] = useState({ title: doc.title || '', md: doc.md || '' });
  const save = () => {
    if (!f.title.trim()) return toast('Įrašyk pavadinimą');
    const md = f.md.match(/^#\s/m) ? f.md : `# ${f.title}\n\n${f.md}`;
    editSection('library', (d) => {
      const list = d || [];
      const i = list.findIndex((x) => x.id === doc.id);
      const item = { id: doc.id, title: f.title.trim(), md, u: Date.now() };
      if (i >= 0) list[i] = item;
      else list.push(item);
      return list;
    });
    onClose();
  };
  return (
    <Sheet title={doc.title ? 'Redaguoti' : 'Nauja medžiaga'} onClose={onClose} wide>
      <div class="stack">
        <Field label="Pavadinimas" value={f.title} onInput={(v) => setF({ ...f, title: v })} />
        <Field label="Tekstas (Markdown: # antraštė, - sąrašas, | lentelė |)" multiline rows={14} value={f.md} onInput={(v) => setF({ ...f, md: v })} />
        <label class="btn btn-sm" style="align-self:flex-start">
          <Icon name="upload" size={16} /> Įkelti .md / .txt failą
          <input
            type="file"
            class="hide"
            accept=".md,.txt,text/plain,text/markdown"
            onChange={async (e) => {
              const file = e.currentTarget.files?.[0];
              if (!file) return;
              const text = await file.text();
              setF({ title: f.title || titleOf(text) || file.name.replace(/\.\w+$/, ''), md: text });
            }}
          />
        </label>
        <button class="btn-primary" onClick={save}>
          Išsaugoti
        </button>
        <small>Medžiaga keliauja užšifruotame būrio pakete – ją matys tik būrio nariai.</small>
      </div>
    </Sheet>
  );
}

export function Library({ doc }) {
  const s = useStore();
  const own = (s.pkg.sections.library?.data || []).map((d) => ({ ...d, builtin: false }));
  const all = [...own, ...builtinDocs()];
  const editable = can('library', s);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);

  if (doc) {
    const d = all.find((x) => x.id === doc);
    if (!d) {
      go('/biblioteka');
      return null;
    }
    return (
      <>
        <TopBar
          title={d.title}
          sub={d.builtin ? 'Bendra medžiaga' : 'Būrio medžiaga'}
          back="/biblioteka"
          right={
            editable &&
            !d.builtin && (
              <button class="icon-btn" onClick={() => setEditing(d)} aria-label="Redaguoti">
                <Icon name="edit" />
              </button>
            )
          }
        />
        <main class="page">
          <Md text={d.md ?? d.gen?.()} />
          {editable && !d.builtin && (
            <button
              class="btn-danger btn-sm"
              style="margin-top:20px"
              onClick={() => {
                if (!confirm('Pašalinti šią medžiagą?')) return;
                editSection('library', (list) => list.filter((x) => x.id !== d.id));
                go('/biblioteka');
              }}
            >
              Pašalinti
            </button>
          )}
        </main>
        {editing && <DocEditor doc={editing} onClose={() => setEditing(null)} />}
      </>
    );
  }

  const ql = q.trim().toLowerCase();
  const match = (d) => !ql || d.title.toLowerCase().includes(ql) || (d.md || '').toLowerCase().includes(ql);

  return (
    <>
      <TopBar title="Biblioteka" sub="Veikia be interneto" back="/daugiau" right={editable && <button class="btn-sm btn-primary" onClick={() => setEditing({ id: randomId(4) })}><Icon name="plus" size={16} /> Pridėti</button>} />
      <main class="page">
        <input type="search" placeholder="Ieškoti…" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        {own.filter(match).length > 0 && <div class="section-title">Būrio medžiaga</div>}
        <div class="list">
          {own.filter(match).map((d) => (
            <a href={`#/biblioteka/${encodeURIComponent(d.id)}`}>
              <Icon name="book" />
              <span class="grow">{d.title}</span>
              <span class="chev">
                <Icon name="chev" size={16} />
              </span>
            </a>
          ))}
        </div>
        <div class="section-title">Bendra medžiaga</div>
        <div class="list">
          {builtinDocs()
            .filter(match)
            .map((d) => (
              <a href={`#/biblioteka/${encodeURIComponent(d.id)}`}>
                <Icon name="book" />
                <span class="grow">{d.title}</span>
                <span class="chev">
                  <Icon name="chev" size={16} />
                </span>
              </a>
            ))}
        </div>
        <p class="muted" style="font-size:13px;margin-top:12px">Bendra medžiaga parengta pagal LKA šablonus (FCORD, WARNO, backbrief, PVP bloknotą) ir LK raportų formas.</p>
      </main>
      {editing && <DocEditor doc={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

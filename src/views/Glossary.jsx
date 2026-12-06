import { useState } from 'preact/hooks';
import { TopBar } from '../app.jsx';
import { GLOSSARY } from '../lib/glossary.js';
import { NatoTable, RadioGuide } from '../components/Nato.jsx';
import { PROWORDS } from '../lib/nato.js';

const CATS = ['Visi', 'Radijo procedūra', 'NATO abėcėlė', ...new Set(GLOSSARY.map((g) => g.c))];

export function Glossary() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Visi');
  const ql = q.trim().toLowerCase();
  const all = [...GLOSSARY, ...PROWORDS.map(([w, en, d]) => ({ c: 'Radijo procedūra', t: [w, en], d }))];
  const list = all.filter((g) => (cat === 'Visi' || g.c === cat) && (!ql || g.t.some((t) => t.toLowerCase().includes(ql)) || g.d.toLowerCase().includes(ql) || (g.x || '').toLowerCase().includes(ql))).sort((a, b) => a.t[0].localeCompare(b.t[0], 'lt'));
  return (
    <>
      <TopBar title="Žodynas" sub={`${GLOSSARY.length + PROWORDS.length} santrumpos ir terminai`} back="/daugiau" />
      <main class="page stack">
        <input type="search" placeholder="Ieškoti: PACE, LD, sužeist…" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        <div class="chips-row">
          {CATS.map((c) => (
            <button class={`chip ${cat === c ? 'accent' : ''}`} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
        {cat === 'NATO abėcėlė' ? (
          <NatoTable />
        ) : cat === 'Radijo procedūra' && !ql ? (
          <RadioGuide />
        ) : (
        <div class="list">
          {list.map((g) => (
            <div class="gl">
              <div class="gl-t mono">{g.t.join(' / ')}</div>
              <div>
                <div>{g.d}</div>
                {g.x && <small>{g.x}</small>}
              </div>
            </div>
          ))}
          {!list.length && <div class="muted">Nerasta.</div>}
        </div>
        )}
      </main>
    </>
  );
}

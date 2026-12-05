// Santrumpos tekste tampa paspaudžiamos – paaiškinimas atsiranda apačioje, ekranas lieka švarus
import { useEffect, useState } from 'preact/hooks';
import { TERM_RE, termEntry } from '../lib/glossary.js';
import { Sheet } from './ui.jsx';

export function T({ text }) {
  if (!text) return null;
  const s = String(text);
  const out = [];
  let last = 0;
  for (const m of s.matchAll(TERM_RE)) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const t = m[1];
    out.push(
      <span class="term" role="button" tabIndex={0} onClick={(e) => (e.stopPropagation(), window.dispatchEvent(new CustomEvent('burys-term', { detail: t })))}>
        {t}
      </span>
    );
    last = m.index + t.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return <>{out}</>;
}

export function TermHost() {
  const [t, setT] = useState(null);
  useEffect(() => {
    const on = (e) => setT(e.detail);
    window.addEventListener('burys-term', on);
    return () => window.removeEventListener('burys-term', on);
  }, []);
  const g = t && termEntry(t);
  if (!g) return null;
  return (
    <Sheet title={g.t.join(' / ')} onClose={() => setT(null)}>
      <p style="margin:0;font-size:18px;font-weight:700">{g.d}</p>
      {g.x && <p class="muted">{g.x}</p>}
      <a href="#/zodynas" class="btn btn-sm" onClick={() => setT(null)}>
        Visas žodynas
      </a>
    </Sheet>
  );
}

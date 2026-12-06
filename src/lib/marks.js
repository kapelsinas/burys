// Žymės žemėlapyje iš trijų vietų: būrio (BV), skyrių (SKV – matys visi) ir mano (tik šiame telefone)
import { updateLocal } from './store.js';
import { editSection, meOf, can } from './hooks.js';
import { squadOfMember, squads } from './pkg.js';
import { normalizeFeature } from './mapdraw.js';

export function allMarks(s) {
  const pkg = s.pkg;
  const out = (pkg.sections.map.data.features || []).map((f) => ({ ...normalizeFeature(f), src: 'bv' }));
  for (const u of squads(pkg)) for (const f of pkg.sections['smap:' + u.id]?.data?.features || []) out.push({ ...normalizeFeature(f), src: 'sq:' + u.id, srcName: u.name });
  for (const f of s.local.myFeatures || []) out.push({ ...normalizeFeature(f), src: 'me' });
  return out;
}

export const srcGroup = (src) => (src === 'bv' ? 'bv' : src === 'me' ? 'me' : 'sq');
export const SRC_GROUPS = { bv: 'Būrio (BV)', sq: 'Skyrių', me: 'Mano (tik šiame telefone)' };

export function targetsFor(s) {
  const me = meOf(s);
  const t = [];
  if (can('map', s)) t.push({ value: 'bv', label: 'Visam būriui' });
  const sq = me && squadOfMember(s.pkg, me);
  if (sq && me.role !== 'BV' && can('smap:' + sq.id, s)) t.push({ value: 'sq:' + sq.id, label: `${sq.name} (matys visi)` });
  t.push({ value: 'me', label: 'Tik man' });
  return t;
}

export const canEditMark = (s, f) => f.src === 'me' || (f.src === 'bv' ? can('map', s) : can('smap:' + f.src.slice(3), s));

const clean = ({ src, srcName, ...f }) => f;

export function saveMark(src, item) {
  const it = clean(item);
  const up = (list) => {
    const l = [...(list || [])];
    const i = l.findIndex((x) => x.id === it.id);
    if (i >= 0) l[i] = it;
    else l.push(it);
    return l;
  };
  if (src === 'bv') editSection('map', (m) => ({ ...m, features: up(m.features) }));
  else if (src === 'me') updateLocal((l) => ({ ...l, myFeatures: up(l.myFeatures) }));
  else editSection('smap:' + src.slice(3), (d) => ({ ...(d || {}), features: up(d?.features) }));
}

export function deleteMark(src, id) {
  const rm = (list) => (list || []).filter((x) => x.id !== id);
  if (src === 'bv') editSection('map', (m) => ({ ...m, features: rm(m.features) }));
  else if (src === 'me') updateLocal((l) => ({ ...l, myFeatures: rm(l.myFeatures) }));
  else editSection('smap:' + src.slice(3), (d) => ({ ...(d || {}), features: rm(d?.features) }));
}

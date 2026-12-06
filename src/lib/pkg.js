// Būrio paketas: viskas, kas bendra visiems būrio nariams.
// Kiekviena sekcija turi savo atnaujinimo laiką (u) – sujungiant laimi naujesnė.
import { randomId } from './crypto.js';
import { ROLES, missionTemplate, DEFAULT_INVENTORY } from './templates.js';
import { groupLabel } from './eigos.js';

export function newPackage({ name, bvName, bvRank }) {
  const id = randomId(6);
  const bvId = randomId(5);
  const now = Date.now();
  const units = [
    { id: 'hq', name: 'Vadovybė', kind: 'hq', parentId: null, callsign: '' },
    { id: 's1', name: '1 skyrius', kind: 'squad', parentId: null, callsign: 'S1' },
    { id: 's1a', name: '1 sk. A grandis', kind: 'team', parentId: 's1', callsign: 'S1A' },
    { id: 's1b', name: '1 sk. B grandis', kind: 'team', parentId: 's1', callsign: 'S1B' },
    { id: 's2', name: '2 skyrius', kind: 'squad', parentId: null, callsign: 'S2' },
    { id: 's2a', name: '2 sk. A grandis', kind: 'team', parentId: 's2', callsign: 'S2A' },
    { id: 's2b', name: '2 sk. B grandis', kind: 'team', parentId: 's2', callsign: 'S2B' },
    { id: 's3', name: '3 skyrius', kind: 'squad', parentId: null, callsign: 'S3' },
    { id: 's3a', name: '3 sk. A grandis', kind: 'team', parentId: 's3', callsign: 'S3A' },
    { id: 's3b', name: '3 sk. B grandis', kind: 'team', parentId: 's3', callsign: 'S3B' }
  ];
  const sec = (data) => ({ u: now, by: bvId, data });
  return {
    v: 1,
    id,
    createdAt: now,
    sections: {
      meta: sec({ name: name || '1 būrys', note: '' }),
      units: sec(units),
      'members:hq': sec([{ id: bvId, name: bvName || 'Būrio vadas', rank: bvRank || '', role: 'BV', unitId: 'hq', callsign: 'A1', status: 'OK' }]),
      'members:s1': sec([]),
      'members:s2': sec([]),
      'members:s3': sec([]),
      mission: sec(missionTemplate('gynyba')),
      comms: sec(defaultComms()),
      map: sec({ features: [] }),
      inventory: sec({ items: DEFAULT_INVENTORY.map((x) => ({ id: randomId(4), ...x, issued: {} })) }),
      notices: sec([]),
      library: sec([])
    },
    _bvId: bvId
  };
}

export function defaultComms() {
  return {
    pace: { p: 'Radijo ryšys būrio tinklu', a: 'Nebylaus valdymo signalai (rankos, švilpukas)', c: 'Pasiuntiniai', e: 'Nutrūkus ryšiui > 30 min. – sk. vadai atvyksta į BVG kas valandą' },
    nets: [
      { id: 'n1', name: 'Kuopos valdymo', primary: '', alt: '' },
      { id: 'n2', name: 'Būrio', primary: '', alt: '' }
    ],
    callsigns: [{ id: 'c1', who: 'Kuopos vadas', callsign: 'KV' }],
    passwords: [],
    running: { even: 'VILKAS – VILKAS – VILKAS', odd: 'LAPĖ – LAPĖ – LAPĖ' },
    recognition: { day: '', night: '' },
    codewords: [],
    codepoints: [],
    radioChecks: '',
    notes: ''
  };
}

// ---------- skaitymas ----------
export const units = (pkg) => pkg?.sections?.units?.data || [];
export const unitById = (pkg, id) => units(pkg).find((u) => u.id === id);
export const squads = (pkg) => units(pkg).filter((u) => u.kind === 'squad');
export const teamsOf = (pkg, squadId) => units(pkg).filter((u) => u.parentId === squadId);

// Kuriai sekcijai priklauso padalinys: komandos nariai saugomi jų skyriaus sekcijoje
export function sectionUnitId(pkg, unitId) {
  const u = unitById(pkg, unitId);
  if (!u) return 'hq';
  if (u.kind === 'team') return u.parentId;
  return u.id;
}

export function members(pkg) {
  if (!pkg) return [];
  const all = [];
  for (const [k, s] of Object.entries(pkg.sections)) if (k.startsWith('members:')) all.push(...(s.data || []));
  return all;
}

export const memberById = (pkg, id) => members(pkg).find((m) => m.id === id);
export const roleLabel = (r) => ROLES[r]?.label || r || '–';
export const roleShort = (r) => ROLES[r]?.short || r || '–';

export function squadOfMember(pkg, m) {
  if (!m) return null;
  const sid = sectionUnitId(pkg, m.unitId);
  return sid === 'hq' ? null : unitById(pkg, sid);
}

export function membersOfUnit(pkg, unitId) {
  const ids = new Set([unitId, ...units(pkg).filter((u) => u.parentId === unitId).map((u) => u.id)]);
  return members(pkg).filter((m) => ids.has(m.unitId));
}

export const leaderOf = (pkg, squadId) => members(pkg).find((m) => m.role === 'SKV' && sectionUnitId(pkg, m.unitId) === squadId);

// ---------- teisės ----------
// Vadavietės įrašus veda vadai ir ryšininkas – kiekvienas savo sekcijoje, todėl niekas neperrašo kito įrašų
export const CP_ROLES = ['BV', 'BVP', 'RYS', 'SKV', 'GV'];

export function canEdit(pkg, me, sectionKey) {
  if (!me) return false;
  if (me.role === 'BV') return true;
  if (sectionKey === 'inventory') return me.role === 'BVP';
  if (sectionKey === 'notices') return me.role === 'BVP';
  if (sectionKey === 'comms') return me.role === 'RYS';
  if (sectionKey === 'guard') return ['BVP', 'SKV'].includes(me.role);
  if (sectionKey.startsWith('cp:')) return sectionKey === 'cp:' + me.id && CP_ROLES.includes(me.role);
  if (sectionKey.startsWith('smap:')) return me.role === 'SKV' && sectionUnitId(pkg, me.unitId) === sectionKey.slice(5);
  if (sectionKey.startsWith('members:')) {
    const sid = sectionKey.slice(8);
    if (me.role === 'BVP' && sid === 'hq') return false;
    return me.role === 'SKV' && sectionUnitId(pkg, me.unitId) === sid;
  }
  return false;
}

// ---------- rašymas ----------
export function withSection(pkg, key, fn, byId) {
  const prev = pkg.sections[key]?.data;
  const data = fn(structuredClone(prev));
  return { ...pkg, sections: { ...pkg.sections, [key]: { u: Date.now(), by: byId || null, data } } };
}

export function moveMember(pkg, memberId, patch, byId) {
  const m = memberById(pkg, memberId);
  if (!m) return pkg;
  const next = { ...m, ...patch };
  const fromKey = 'members:' + sectionUnitId(pkg, m.unitId);
  const toKey = 'members:' + sectionUnitId(pkg, next.unitId);
  let p = pkg;
  if (fromKey === toKey) {
    p = withSection(p, fromKey, (arr) => arr.map((x) => (x.id === memberId ? next : x)), byId);
  } else {
    p = withSection(p, fromKey, (arr) => arr.filter((x) => x.id !== memberId), byId);
    p = withSection(p, toKey, (arr) => [...(arr || []), next], byId);
  }
  return p;
}

export function addMember(pkg, m, byId) {
  const key = 'members:' + sectionUnitId(pkg, m.unitId);
  return withSection(pkg, key, (arr) => [...(arr || []), { id: randomId(5), status: 'OK', callsign: '', rank: '', ...m }], byId);
}

export function removeMember(pkg, memberId, byId) {
  const m = memberById(pkg, memberId);
  if (!m) return pkg;
  return withSection(pkg, 'members:' + sectionUnitId(pkg, m.unitId), (arr) => arr.filter((x) => x.id !== memberId), byId);
}

// ---------- sujungimas ----------
export function mergePackages(local, remote) {
  if (!local) return { pkg: remote, changed: Object.keys(remote.sections) };
  if (!remote || remote.id !== local.id) return { pkg: local, changed: [] };
  const sections = { ...local.sections };
  const changed = [];
  for (const [k, rs] of Object.entries(remote.sections)) {
    const ls = sections[k];
    if (!ls || (rs.u || 0) > (ls.u || 0)) {
      sections[k] = rs;
      changed.push(k);
    }
  }
  return { pkg: { ...local, sections }, changed };
}

export function sectionsNewerThan(pkg, ts) {
  return Object.entries(pkg.sections).filter(([, s]) => (s.u || 0) > ts).map(([k]) => k);
}

export const SECTION_LABELS = {
  meta: 'Būrio duomenys',
  units: 'Padaliniai',
  mission: 'Misija',
  comms: 'Ryšiai ir slaptažodžiai',
  map: 'Žemėlapis',
  inventory: 'Inventorius',
  notices: 'Pranešimai',
  library: 'Biblioteka',
  guard: 'Budėjimo grafikas'
};

export function sectionLabel(pkg, key) {
  if (key.startsWith('members:')) return 'Sudėtis: ' + (unitById(pkg, key.slice(8))?.name || key.slice(8));
  if (key.startsWith('cp:')) return 'Vadavietė: ' + (memberById(pkg, key.slice(3))?.name || '…');
  if (key.startsWith('smap:')) return 'Žemėlapis: ' + (unitById(pkg, key.slice(5))?.name || key.slice(5));
  return SECTION_LABELS[key] || key;
}

// Užduotys pagal fazes konkrečiam nariui
// Kas kokią užduotį gauna fazėje: skyriaus (pagal grupę), grandies, rolės. „Visi“ – phase.actions.
export function taskKeysFor(pkg, m) {
  if (!m) return [];
  const squad = squadOfMember(pkg, m);
  const keys = [];
  if (squad) keys.push(squad.id);
  if (m.unitId && m.unitId !== squad?.id && m.unitId !== 'hq') keys.push(m.unitId);
  keys.push(m.role);
  if (ROLES[m.role]?.like) keys.push(ROLES[m.role].like);
  return keys;
}

export function taskLabel(pkg, k, mission = pkg?.sections?.mission?.data) {
  const u = unitById(pkg, k);
  if (u) {
    const g = groupLabel(mission?.type, mission?.groups?.[k]);
    return g ? `${u.name} – ${g}` : u.name;
  }
  return ROLES[k]?.label || k;
}

export function tasksFor(pkg, m, phases = pkg?.sections?.mission?.data?.phases) {
  const mission = pkg?.sections?.mission?.data;
  if (!phases || !m) return [];
  const keys = taskKeysFor(pkg, m);
  return phases.map((ph) => ({
    phase: ph,
    items: keys.map((k) => ({ key: k, label: taskLabel(pkg, k, mission), text: ph.tasks?.[k] })).filter((x) => x.text && x.text.trim())
  }));
}

// Dabartinė fazė: BV nustato visiems (mission.now), bet kiekvienas gali pasislinkti savo telefone
// (pvz. išgirdęs per radiją). Galioja naujesnis.
export function phaseNow(mission, local) {
  if (!mission?.phases?.length) return null;
  const bv = mission.now;
  const mine = local?.phase?.[mission.id || 'm'];
  const pick = mine && (!bv || mine.at > bv.at) ? { ...mine, src: 'me' } : bv ? { ...bv, src: 'bv' } : null;
  if (!pick) return null;
  return { ...pick, i: Math.max(0, Math.min(mission.phases.length - 1, pick.i)) };
}

// Dabartinis slaptažodis
// Slaptažodis galioja nuo savo pradžios iki kito pradžios (pvz. vienas iki vidurnakčio, kitas po vidurnakčio).
// Seni įrašai (data + nuo–iki) verčiami į pradžią.
export const pwStart = (p) => p.start || (p.date ? `${p.date}T${(p.from || '00:00').padStart(5, '0')}` : '');

export function passwordsSorted(comms) {
  return [...(comms?.passwords || [])].filter((p) => pwStart(p)).sort((a, b) => pwStart(a).localeCompare(pwStart(b)));
}

export function currentPassword(comms, now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const nowS = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const list = passwordsSorted(comms);
  let cur = null;
  let next = null;
  for (const p of list) {
    if (pwStart(p) <= nowS) cur = p;
    else if (!next) next = p;
  }
  if (!cur) return null;
  return { ...cur, until: next ? pwStart(next) : null, next };
}

export function runningPassword(comms, now = new Date()) {
  const even = now.getDate() % 2 === 0;
  return { even, text: even ? comms?.running?.even : comms?.running?.odd };
}

// Personalo statusas saugomas BVP inventoriaus sekcijoje (BVP gali keisti be sudėties teisių)
export const statusOf = (pkg, memberId) => pkg?.sections?.inventory?.data?.status?.[memberId] || 'OK';

export function personnelSummary(pkg) {
  const all = members(pkg).filter((m) => statusOf(pkg, m.id) !== 'OUT');
  const ok = all.filter((m) => statusOf(pkg, m.id) === 'OK').length;
  const pct = all.length ? Math.round((ok / all.length) * 100) : 100;
  return { total: all.length, ok, pct };
}

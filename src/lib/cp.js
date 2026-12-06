// Vadavietė: kas, kur ir kada išėjo (su 5 punktų planu), ryšio patikros, grįžimai, žurnalas, budėjimas.
// Kiekvienas vadas rašo tik į savo sekciją „cp:<id>“, rodinys sujungia visas – sinchronizuojant niekas nedingsta.
import { getState } from './store.js';
import { editSection, meOf, can } from './hooks.js';
import { memberById, CP_ROLES } from './pkg.js';
import { randomId } from './crypto.js';

export const OUT_TYPES = {
  PAT: 'Patrulis',
  ZV: 'Žvalgyba',
  SP: 'Stebėjimo postas',
  PAS: 'Pasala',
  LOG: 'Aprūpinimas',
  MED: 'Evakuacija',
  KT: 'Kita'
};

export const LOG_QUICK = ['Ryšio patikra – gerai', 'Kontaktas su priešu', 'Gautas raportas', 'Gautas įsakymas', 'Pastebėjimas', 'Pozicija užimta'];

const KEEP_MS = 7 * 86400e3;

export const canCp = (s = getState()) => {
  const me = meOf(s);
  return !!me && CP_ROLES.includes(me.role) && can('cp:' + me.id, s);
};

export function cpData(pkg, now = Date.now()) {
  const outs = [];
  const ev = [];
  for (const [k, sec] of Object.entries(pkg.sections)) {
    if (!k.startsWith('cp:')) continue;
    const by = k.slice(3);
    for (const o of sec.data?.outs || []) outs.push({ ...o, by });
    for (const e of sec.data?.ev || []) ev.push({ ...e, by });
  }
  ev.sort((a, b) => b.at - a.at);
  const list = outs
    .map((o) => {
      const mine = ev.filter((e) => e.ref === o.id);
      const ret = mine.find((e) => e.t === 'ret') || null;
      const cks = mine.filter((e) => e.t === 'ck');
      const ext = mine.find((e) => e.t === 'ext');
      const until = ext ? ext.until : o.until;
      const last = Math.max(o.at, ...cks.map((e) => e.at));
      const late = !ret && until && now > until ? now - until : 0;
      const ckDue = !ret && o.ck ? last + o.ck * 60e3 : 0;
      return { ...o, until, ret, last, cks: cks.length, late, ckLate: ckDue && now > ckDue ? now - ckDue : 0 };
    })
    .sort((a, b) => b.at - a.at);
  return { outs: list, active: list.filter((o) => !o.ret), back: list.filter((o) => o.ret), ev };
}

function write(fn) {
  const s = getState();
  const me = meOf(s);
  if (!me) return;
  editSection('cp:' + me.id, (d) => {
    const x = { outs: [], ev: [], ...(d || {}) };
    fn(x);
    const cut = Date.now() - KEEP_MS;
    x.ev = x.ev.filter((e) => e.at > cut);
    x.outs = x.outs.filter((o) => o.at > cut);
    return x;
  });
}

export function logEntry(text, extra = {}) {
  write((x) => x.ev.push({ id: randomId(4), at: Date.now(), t: 'log', text, ...extra }));
}

export function addOut(o) {
  const id = randomId(4);
  const at = Date.now();
  write((x) => {
    x.outs.push({ ...o, id, at });
    x.ev.push({ id: randomId(4), at, t: 'out', ref: id, text: `${o.cs || OUT_TYPES[o.type]} (${OUT_TYPES[o.type].toLowerCase()}, ${o.n} kar.) išėjo${o.dest ? ' → ' + o.dest : ''}` });
  });
  return id;
}

export function checkOut(o, text = '') {
  write((x) => x.ev.push({ id: randomId(4), at: Date.now(), t: 'ck', ref: o.id, text: `Ryšys su ${o.cs || OUT_TYPES[o.type]}${text ? ': ' + text : ' – gerai'}` }));
}

export function extendOut(o, until) {
  write((x) => x.ev.push({ id: randomId(4), at: Date.now(), t: 'ext', ref: o.id, until, text: `${o.cs || OUT_TYPES[o.type]} grįžimas pratęstas` }));
}

export function returnOut(o, n, note = '') {
  write((x) =>
    x.ev.push({ id: randomId(4), at: Date.now(), t: 'ret', ref: o.id, n, text: `${o.cs || OUT_TYPES[o.type]} grįžo ${n}/${o.n}${n < o.n ? ' – TRŪKSTA ' + (o.n - n) : ''}${note ? '. ' + note : ''}` })
  );
}

export const authorName = (pkg, id) => {
  const m = memberById(pkg, id);
  return m ? m.callsign || m.name : '…';
};

// Ar narys šiuo metu išėjęs
export const myOut = (cp, memberId) => cp.active.find((o) => (o.ids || []).includes(memberId) || o.leadId === memberId);

// ---------- budėjimas ----------
export const guardOf = (pkg) => pkg?.sections?.guard?.data || { shifts: [] };

export function guardNow(pkg, now = Date.now()) {
  const sh = [...guardOf(pkg).shifts].sort((a, b) => a.from - b.from);
  const cur = sh.filter((x) => x.from <= now && now < x.to);
  const next = sh.find((x) => x.from > now);
  return { shifts: sh, cur, next };
}

export function myShifts(pkg, memberId, now = Date.now()) {
  return guardNow(pkg, now).shifts.filter((x) => x.to > now && (x.ids || []).includes(memberId));
}

// Grafikas: nuo „from“ kas „len“ min., „n“ pamainų po „per“ žmones, eilės tvarka iš sąrašo (pirma tie, kurie nėra išėję)
export function makeShifts({ from, len, count, per, pool }) {
  const out = [];
  let k = 0;
  for (let i = 0; i < count; i++) {
    const ids = [];
    for (let j = 0; j < per && pool.length; j++) ids.push(pool[k++ % pool.length]);
    out.push({ id: randomId(4), from: from + i * len * 60e3, to: from + (i + 1) * len * 60e3, ids });
  }
  return out;
}

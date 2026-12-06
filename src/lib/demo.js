// Demo būrys: BV, vadovybė ir 3 skyriai po 14 karių (SV, 2 VŠ/GV, K, KP, G, GP, TŠ, ŠG, DRO, šauliai),
// pilnas gynybos įsakymas, ryšiai, žemėlapis, vadavietė ir budėjimas. Vardai išgalvoti.
import { newPackage } from './pkg.js';
import { missionTemplate } from './templates.js';
import { exampleMission } from './orderExamples.js';
import { parseCoord } from './geo.js';
import { randomId } from './crypto.js';

const FIRST = 'ABDEGIJKLMNPRSTVŽ';
const SURN = [
  ['Petrauskas', 'Jankauskas', 'Kazlauskas', 'Stankevičius', 'Vasiliauskas', 'Žukauskas', 'Butkus', 'Paulauskas', 'Urbonas', 'Kavaliauskas', 'Navickas', 'Ramanauskas', 'Savickas', 'Rimkus'],
  ['Balčiūnas', 'Žilinskas', 'Baranauskas', 'Lukoševičius', 'Vaitkus', 'Mockus', 'Sakalauskas', 'Ivanauskas', 'Stankus', 'Tamošiūnas', 'Gudaitis', 'Adomaitis', 'Bružas', 'Černiauskas'],
  ['Daukša', 'Grigas', 'Jonaitis', 'Kairys', 'Lapinskas', 'Matulis', 'Norkus', 'Pocius', 'Radzevičius', 'Sadauskas', 'Valaitis', 'Žemaitis', 'Kučinskas', 'Mažeika']
];

// Skyriaus sudėtis: [rolė, grandis (a/b, null – skyrius), laipsnis]
const SQUAD = [
  ['SKV', null, 'srž.'],
  ['GV', 'a', 'j. srž.'],
  ['KS', 'a', 'kar.'],
  ['KSP', 'a', 'kar.'],
  ['SG', 'a', 'kar.'],
  ['DR', 'a', 'kar.'],
  ['S', 'a', 'eil.'],
  ['GV', 'b', 'j. srž.'],
  ['GS', 'b', 'kar.'],
  ['GSP', 'b', 'kar.'],
  ['TS', 'b', 'kar.'],
  ['S', 'b', 'eil.'],
  ['S', 'b', 'eil.'],
  ['S', 'a', 'eil.']
];
const SHORT = { SKV: 'SV', GV: 'VŠ', KS: 'K', KSP: 'KP', GS: 'G', GSP: 'GP', TS: 'TŠ', SG: 'ŠG', DR: 'DRO', S: 'Š' };

const nm = (i, j) => `${FIRST[(i * 5 + j * 3) % FIRST.length]}. ${SURN[i][j]}`;

// Eilutės vedliui („Užpildyti pavyzdžiu“): tvarka parinkta taip, kad grandys susidėliotų kaip demo
export function demoSquadLines(i) {
  const order = [0, 1, 7, 8, 2, 9, 3, 10, 4, 11, 5, 12, 6, 13];
  return order.map((k) => `${SQUAD[k][2]} ${nm(i, k)}, ${SHORT[SQUAD[k][0]]}`).join('\n');
}

const ll = (mgrs) => {
  const p = parseCoord(mgrs);
  return [+p.lat.toFixed(6), +p.lon.toFixed(6)];
};
const F = (kind, name, pts, note = '') => ({ id: randomId(4), kind, name, coords: pts.map(ll), note });

export function demoPackage() {
  const pkg = newPackage({ name: 'Demo būrys (pratybos)', bvName: 'V. Vadovas', bvRank: 'j. ltn.' });
  const bvId = pkg._bvId;
  delete pkg._bvId;
  const now = Date.now();
  const sec = (data, by = bvId, u = now) => ({ u, by, data });
  pkg.sections.meta.data.demo = true;

  // ---------- sudėtis ----------
  const hq = pkg.sections['members:hq'].data;
  const H = (role, name, rank, callsign) => {
    const m = { id: randomId(5), name, rank, role, unitId: 'hq', callsign, status: 'OK' };
    hq.push(m);
    return m;
  };
  const bvp = H('BVP', 'R. Būrininkas', 'vyr. srž.', 'A2');
  const rys = H('RYS', 'L. Ryšininkas', 'kar.', 'A3');
  H('PAR', 'M. Medikas', 'kar.', 'A4');
  const sq = {};
  ['s1', 's2', 's3'].forEach((sid, i) => {
    const list = SQUAD.map(([role, team, rank], j) => ({
      id: randomId(5),
      name: nm(i, j),
      rank,
      role,
      unitId: team ? sid + team : sid,
      callsign: role === 'SKV' ? `S${i + 1}` : role === 'GV' ? `S${i + 1}${team.toUpperCase()}` : '',
      status: 'OK'
    }));
    pkg.sections['members:' + sid] = sec(list);
    sq[sid] = list;
  });

  // ---------- įsakymas (gynyba – dažniausiai užimama pozicija) ----------
  const base = missionTemplate('gynyba');
  pkg.sections.mission = sec(exampleMission('gynyba', base, ['s1', 's2', 's3']));

  // ---------- ryšiai ----------
  const day = (d, h = 0) => {
    const x = new Date();
    x.setDate(x.getDate() + d);
    x.setHours(h, 0, 0, 0);
    const p = (n) => String(n).padStart(2, '0');
    return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:00`;
  };
  const c = pkg.sections.comms.data;
  c.nets = [
    { id: 'n1', name: 'Kuopos valdymo', primary: 'F1 – 41.250', alt: 'F2 – 43.775' },
    { id: 'n2', name: 'Būrio', primary: 'F3 – 45.125', alt: 'F4 – 46.600' }
  ];
  c.callsigns = [
    { id: 'c1', who: 'Kuopos vadas', callsign: 'KV' },
    { id: 'c2', who: 'Būrio vadas', callsign: 'A1' },
    { id: 'c3', who: 'BVP', callsign: 'A2' },
    { id: 'c4', who: '1 / 2 / 3 skyrius', callsign: 'S1 / S2 / S3' },
    { id: 'c5', who: 'Ugnies valdymo centras', callsign: 'UVC' }
  ];
  c.passwords = [
    { id: 'p1', start: day(-1), challenge: 'BEBRAS', reply: 'VARTAI' },
    { id: 'p2', start: day(0), challenge: 'RŪTA', reply: 'PIEVA' },
    { id: 'p3', start: day(1), challenge: 'ŠILAS', reply: 'KALNAS' },
    { id: 'p4', start: day(2), challenge: 'ERELIS', reply: 'TILTAS' }
  ];
  c.recognition = { day: 'Ranka iškelta su šalmu', night: '2 trumpi raudono žibinto blyksniai – atsakas 1 ilgas' };
  c.codewords = [
    { id: 'w1', word: 'GINTARAS', meaning: 'Pozicija užimta' },
    { id: 'w2', word: 'AUDRA', meaning: 'Priešas puola – visi į pozicijas' },
    { id: 'w3', word: 'VILTIS', meaning: 'Atsitraukti į atsarginę poziciją' },
    { id: 'w4', word: 'ŽAIBAS', meaning: 'Užduotis įvykdyta' }
  ];
  c.codepoints = [
    { id: 'k1', code: 'K1', desc: 'Kelių sankryža prie miško', mgrs: '35U LA 79800 30600' },
    { id: 'k2', code: 'K2', desc: 'Tiltelis per upelį', mgrs: '35U LA 81300 31200' },
    { id: 'k3', code: 'K3', desc: 'Pastatų griuvėsiai', mgrs: '35U LA 82100 30400' }
  ];
  c.radioChecks = 'Kas valandą :00 – skyriai A1; naktį (2200–0600) – kas 2 val.';

  // ---------- žemėlapis ----------
  pkg.sections.map = sec({
    features: [
      F('AO', 'OR ribos', ['35U LA 79300 29300', '35U LA 82600 29300', '35U LA 82600 31800', '35U LA 79300 31800']),
      F('BVG', 'BVG', ['35U LA 80400 30100'], 'Būrio vadavietė, RYŠ ir PAR šalia'),
      F('CCP', 'CCP', ['35U LA 80200 29900'], 'Sužeistųjų surinkimas, atsarginis – prie K1'),
      F('LOG', 'Aprūpinimas', ['35U LA 80000 30000']),
      F('SEKT', '1 sk.', ['35U LA 80600 30500', '35U LA 81100 30700', '35U LA 81200 30400', '35U LA 80700 30250']),
      F('SEKT', '2 sk.', ['35U LA 80700 30250', '35U LA 81200 30400', '35U LA 81200 29950', '35U LA 80700 29850']),
      F('SEKT', '3 sk.', ['35U LA 79900 30500', '35U LA 80600 30500', '35U LA 80500 30800', '35U LA 79950 30850']),
      F('NZ', 'NZ 1', ['35U LA 81500 30300', '35U LA 82000 30500', '35U LA 82100 30100', '35U LA 81600 29950']),
      F('SP', 'SP1', ['35U LA 81700 30900'], 'Stebėjimo postas, 2 kariai, keičiami kas 2 val.'),
      F('ENYK', 'Tikėtina priešo kryptis', ['35U LA 83300 30900', '35U LA 82400 30400', '35U LA 81700 30200']),
      F('KLIL', 'Vielos', ['35U LA 81300 30750', '35U LA 81350 29900']),
      F('ZYG', 'Maršrutas ŽV-1', ['35U LA 80400 30100', '35U LA 81000 30800', '35U LA 81700 30900']),
      F('NU', 'AB 1001', ['35U LA 82300 30450'], 'Iš anksto suplanuotas NU taikinys')
    ],
    block: { squares: ['35ULA7929', '35ULA8029', '35ULA8129', '35ULA8229', '35ULA7930', '35ULA8030', '35ULA8130', '35ULA8230', '35ULA7931', '35ULA8031', '35ULA8131', '35ULA8231'] }
  });

  // ---------- pranešimai ----------
  pkg.sections.notices = sec([
    { id: randomId(4), ts: now - 40 * 60e3, by: bvId, to: 'all', text: 'Ginklų ir ekipuotės patikra (PCI) 1800 prie BVG. Skyrių VŠ – personalo ir šaudmenų skaičiai.' },
    { id: randomId(4), ts: now - 15 * 60e3, by: bvId, to: 's2', text: '2 skyriui: SP1 pamaina 2000. Pasiimti naktinio matymo prietaisą.' }
  ]);

  // ---------- vadavietė ----------
  const s2 = sq.s2;
  const patrol = s2.filter((m) => m.unitId === 's2a');
  const pid = randomId(4);
  const pAt = now - 35 * 60e3;
  const back = randomId(4);
  const bAt = now - 3 * 3600e3;
  const s3b = sq.s3.filter((m) => m.unitId === 's3b').slice(0, 4);
  pkg.sections['cp:' + bvId] = sec({
    outs: [
      { id: pid, type: 'PAT', cs: 'S2A', ids: patrol.map((m) => m.id), n: patrol.length, leadId: patrol[0].id, dest: 'K2 – tiltelis, maršrutu ŽV-1', until: pAt + 90 * 60e3, w: 'Laukti 30 min. ir bandyti ryšį (P, A, C). Neprisijungus – S1 vyksta maršrutu ŽV-1 iki K1.', a: 'Grupė: kontaktas – atsitraukti į K1, SALUTE. Likusieji: parengtis 1, SP1 stebi kryptį.', ck: 30, route: 'Maršrutas ŽV-1', note: 'Slaptažodis grįžtant – RŪTA / PIEVA' },
      { id: back, type: 'ZV', cs: 'S3B', ids: s3b.map((m) => m.id), n: s3b.length, leadId: s3b[0].id, dest: 'K3 – griuvėsiai', until: bAt + 60 * 60e3, w: 'Laukti 20 min., tada pranešti BV.', a: 'Nekontaktuoti, stebėti, SALUTE.', ck: 15, route: '', note: '' }
    ],
    ev: [
      { id: randomId(4), at: bAt, t: 'out', ref: back, text: `S3B (žvalgyba, ${s3b.length} kar.) išėjo → K3 – griuvėsiai` },
      { id: randomId(4), at: bAt + 50 * 60e3, t: 'ret', ref: back, n: s3b.length, text: `S3B grįžo ${s3b.length}/${s3b.length}. K3 tuščia, rasta šviežių vėžių į R.` },
      { id: randomId(4), at: now - 2 * 3600e3, t: 'log', text: 'Pozicija užimta (GINTARAS) – pranešta KV.' },
      { id: randomId(4), at: pAt, t: 'out', ref: pid, text: `S2A (patrulis, ${patrol.length} kar.) išėjo → K2 – tiltelis, maršrutu ŽV-1` }
    ]
  });
  pkg.sections['cp:' + rys.id] = sec(
    {
      outs: [],
      ev: [
        { id: randomId(4), at: now - 70 * 60e3, t: 'log', text: 'Ryšio patikra su KV – gerai, girdimumas 5/5.' },
        { id: randomId(4), at: pAt + 30 * 60e3, t: 'ck', ref: pid, text: 'Ryšys su S2A – gerai, pasiekė K1.' }
      ]
    },
    rys.id
  );

  // ---------- budėjimas: nuo dabartinės valandos, po 2, iš visų skyrių pakaitomis ----------
  const out = new Set(patrol.map((m) => m.id));
  const pools = ['s1', 's2', 's3'].map((sid) => sq[sid].filter((m) => m.role !== 'SKV' && !out.has(m.id)));
  const mixed = [];
  for (let i = 0; pools.some((l) => l.length > i); i++) for (const l of pools) if (l[i]) mixed.push(l[i].id);
  const h0 = new Date();
  h0.setMinutes(0, 0, 0);
  const shifts = [];
  for (let i = 0; i < 12; i++) {
    const from = h0.getTime() + i * 3600e3;
    shifts.push({ id: randomId(4), from, to: from + 3600e3, ids: [mixed[(i * 2) % mixed.length], mixed[(i * 2 + 1) % mixed.length]], post: i % 2 ? 'SP1' : 'Įėjimas į poziciją' });
  }
  pkg.sections.guard = sec({ shifts }, bvp.id);

  return { pkg, bvId };
}

export const isDemo = (pkg) => !!pkg?.sections?.meta?.data?.demo;

// Rolės, pareigos ir misijų šablonai.
import { phasesFromDrill, defaultGroups } from './eigos.js';
import { randomId } from './crypto.js';

export const ROLES = {
  BV: { label: 'Būrio vadas', short: 'BV', editor: true },
  BVP: { label: 'Būrio vado pavaduotojas', short: 'BVP', editor: true },
  RYS: { label: 'Ryšininkas', short: 'RYŠ', editor: true },
  PAR: { label: 'Būrio paramedikas', short: 'PAR' },
  SKV: { label: 'Skyriaus vadas', short: 'SKV', editor: true },
  GV: { label: 'Grandies vadas (vyr. šaulys)', short: 'GV' },
  KS: { label: 'Kulkosvaidininkas', short: 'KS' },
  KSP: { label: 'Kulkosvaidininko padėjėjas', short: 'KSP' },
  GS: { label: 'Granatsvaidininkas', short: 'GS' },
  SG: { label: 'Šaulys gelbėtojas', short: 'ŠG' },
  TS: { label: 'Taiklusis šaulys', short: 'TŠ' },
  S: { label: 'Šaulys', short: 'Š' },
  KT: { label: 'Kita', short: '–' }
};

export const ROLE_ORDER = ['BV', 'BVP', 'RYS', 'PAR', 'SKV', 'GV', 'KS', 'KSP', 'GS', 'SG', 'TS', 'S', 'KT'];

export const DUTIES = {
  BV: [
    'Gauna užduotį, vykdo PVP, skelbia WARNO ir kovinį įsakymą.',
    'Skirsto užduotis BVP ir skyrių vadams, prižiūri jų pasirengimą (backbrief, treniruotės).',
    'Valdo būrį mūšio metu, sprendžia dėl rezervo, NU iškvietimo, užduoties nutraukimo.',
    'Raportuoja kuopos vadui (SITREP, KONTREP), perduoda jo nurodymus.'
  ],
  BVP: [
    'Skirsto darbus skyrių vyr. šauliams ir paramedikui (tiesiogiai su jais dirba).',
    'Planuoja įsakymo 4 dalį („APRŪPINIMAS“), įskaitant sužeistųjų ir belaisvių evakuaciją.',
    'Užtikrina, kad skyriai gautų visas reikiamas priemones; nuolat turi aprūpinimo rezervą.',
    'Atsakingas už karių individualų pasirengimą, rutiną ir drausmę būryje.',
    'Su paramediku vaikšto po pozicijas, rūpinasi karių sveikata ir morale.',
    'Vykdo PCI (Pre Combat Inspection); BV iškritus – perima vadovavimą.'
  ],
  RYS: [
    'Užtikrina būrio ryšį su kuopa: stotys, dažniai, šaukiniai, ryšio patikros.',
    'Žino PACE ir pereina prie kito būdo nutrūkus ryšiui.',
    'Veda radijo žurnalą, perduoda raportus pagal formas (SALUTE, SITREP, MEDEVAC).',
    'Gali pristatyti įsakymo 5 dalį („VADOVAVIMAS IR RYŠIAI“).'
  ],
  PAR: [
    'Būrio sužeistųjų surinkimo taške (CCP) ar kitoje vietoje pasiruošęs suteikti MED pagalbą.',
    'Puikiai pažįsta turimas MED priemones, pasiruošęs naudoti ir parankines priemones.',
    'Pasiruošęs organizuoti sužeistojo evakuaciją (MEDEVAC 9 eilučių pranešimas).',
    'Nuolat šalia BVP, vykdo jo nurodymus, padeda aprūpinimo klausimais.',
    'Nuolat seka ir rūpinasi karių sveikata ir morale.'
  ],
  SKV: [
    'Vadovauja skyriui: paskirsto grandis, sektorius, specialybes.',
    'Skelbia skyriaus įsakymą, vykdo treniruotes ir PCC, daro backbrief BV.',
    'Mūšio metu valdo skyriaus ugnį ir manevrą, raportuoja BV.',
    'Po kontakto – reorganizacija ir LACE (vanduo, amunicija, nuostoliai, įranga) BV.'
  ],
  GV: [
    'Vadovauja grandžiai, rodo pavyzdį („daryk kaip aš“).',
    'Kontroliuoja grandies ugnį ir judėjimą, palaiko ryšį su skyriaus vadu.',
    'Tikrina karių ekipuotę ir amuniciją, skyriaus vadui iškritus – perima skyrių.'
  ],
  KS: ['Užtikrina kulkosvaidžio ugnį paskirtame sektoriuje.', 'Prižiūri ginklą, juostas, atsarginį vamzdį.', 'Keičia poziciją tik su padėjėju.'],
  KSP: ['Padeda kulkosvaidininkui: juostos, vamzdžio keitimas, stebėjimas.', 'Kulkosvaidininkui iškritus – perima ginklą.'],
  GS: ['Naikina šarvuotus ir sustiprintus taikinius.', 'Žino užnugario pavojaus zoną, praneša prieš šūvį.'],
  SG: ['Teikia pirmąją pagalbą skyriuje (karys kariui), atneša sužeistąjį į CCP.', 'Turi skyriaus gelbėtojo MED krepšį.'],
  TS: ['Naikina svarbius taikinius (vadai, kulkosvaidininkai) dideliu atstumu.', 'Stebi ir praneša apie priešą.'],
  S: ['Vykdo grandies vado komandas, stebi savo sektorių.', 'Žino slaptažodį, PACE, CCP vietą ir veiksmus esant kontaktui.'],
  KT: ['Pareigas nurodo vadas.']
};

export const CHECKLISTS = {
  ALL: ['Ginklas švarus, užtaisai, dėtuvės', 'Šalmas, liemenė, akiniai', 'PMP paketas ir skarelė', 'Vanduo (NMK 2 l)', 'Žibintuvėlis su raudonu filtru', 'Asmeninis žemėlapis, kompasas', 'Žinau: uždavinį, slaptažodį, CCP vietą, PACE', 'Nereikalingi daiktai palikti (telefonas – tylus)'],
  BVP: ['Amunicijos išdavimo sąrašas', 'Aprūpinimo rezervas pas BVP', 'Belaisvių priemonės (raištis, maišai)', 'Personalo sąrašas ir statusai'],
  PAR: ['MED krepšys patikrintas ir supakuotas pačiam', 'Turnikėtai, spaudžiamieji tvarsčiai, žirklės', 'Pirštinės (kelios poros), markeris, kortelės', 'Šilumą sauganti antklodė', 'Žinau: CCP ir atsarginės CCP vietas'],
  RYS: ['Stotys įkrautos, atsarginės baterijos', 'Dažniai ir šaukiniai užrašyti', 'Ryšio patikra su kuopa atlikta'],
  SKV: ['Skyriaus įsakymas paskelbtas', 'Grandys ir sektoriai paskirti', 'PCC atliktas', 'Backbrief BV atliktas'],
  KS: ['Juostos sukrautos, atsarginis vamzdis', 'Dvikojis, valymo priemonės'],
  GS: ['Šūviai patikrinti, užnugario zona žinoma'],
  SG: ['Skyriaus gelbėtojo MED krepšys']
};

const T = (actions, tasks = {}) => ({ actions, tasks });

export const MISSION_TYPES = {
  gynyba: { label: 'Gynyba' },
  puolimas: { label: 'Puolimas' },
  pasala: { label: 'Pasala' },
  kita: { label: 'Kita užduotis' }
};

// tasks raktai: skyrių id (s1, s2, s3) ir rolės (BV, BVP, RYS, PAR, SKV, KS…). Fazės – iš eigos.js
export function missionTemplate(type) {
  const base = {
    id: randomId(4),
    type,
    title: '',
    dtg: '',
    refs: '',
    maps: '',
    task: '',
    intent: { purpose: '', keyTasks: ['', '', ''], endState: { own: '', eny: '', terrain: '', civ: '' } },
    situation: { weather: '', terrain: '', enemy: '', enemyCOA: '', friendly: '', higherTask: '', higherIntent: '', neighbours: '' },
    phases: phasesFromDrill(type, defaultGroups(type)),
    groups: defaultGroups(type),
    now: null, // { i, at } – dabartinė fazė, nustato BV
    times: [],
    coord: { ccir: { pir: '', ffir: '', eefi: '' }, security: '', actionsOn: [], restrictions: '', abort: '', other: '' },
    sustainment: { concept: '', water: '', food: '', ammo: '', med: '', cas: '', pow: '', other: '' },
    summary: ''
  };

  if (type === 'gynyba') {
    base.coord.actionsOn = [
      { situation: 'Kontaktas žygio metu', action: 'Pagal KV nurodymus; artimiausias skyrius užima gynybą vietoje.' },
      { situation: 'Kontaktas prieš pozicijų užėmimą', action: 'Artimiausias skyrius užima gynybą vietoje, kiti pagal BV komandą.' },
      { situation: 'Oro pavojus (UAV)', action: 'Sustingti priedangoje, nešaudyti, SALUTE.' },
      { situation: 'NU apšaudymas', action: 'Į pozicijas, KONTREP.' },
      { situation: 'SP pastebėjo priešą', action: 'SALUTE BV; SP atsitraukia gavęs komandą arba priešui artėjant arčiau 50 m.' },
      { situation: 'Sužeistasis', action: 'PMP vietoje, grandis neša į CCP, PAR – MEDEVAC per BVP/BV.' }
    ];
  }

  if (type === 'puolimas') {
    base.coord.actionsOn = [
      { situation: 'Kontaktas žygio metu', action: 'Kontaktuojanti grandis ugnis atgal, BV sprendžia: apeiti ar pulti.' },
      { situation: 'Kontaktas prieš LD', action: 'Užimti gynybą vietoje, pranešti KV, laukti sprendimo.' },
      { situation: 'Kliūtis (vielos, minos)', action: 'Sustoti, pranešti, įrengti perėją dengiant ugnimi.' },
      { situation: 'Sužeistasis šturmo metu', action: 'Šturmas tęsiamas, sužeistąjį tvarko SG, po to – CCP.' },
      { situation: 'Priešo kontrataka', action: 'Greita gynyba, NU į kontratakos kelią, rezervas BV komanda.' }
    ];
  }

  if (type === 'pasala') {
    base.coord.actionsOn = [
      { situation: 'Priešas atvyksta iš netikėtos krypties', action: 'Apsaugos grupė praneša, BV sprendžia: perkelti pasalą ar praleisti.' },
      { situation: 'Priešas per didelis', action: 'BV sprendimu priešas praleidžiamas, apie jį – SALUTE KV.' },
      { situation: 'Pasala aptikta prieš iniciavimą', action: 'Iniciuoti nedelsiant arba atsitraukti BV komanda.' },
      { situation: 'Sužeistasis', action: 'Kratymo metu – SG, atsitraukiant nešamas į ORP.' }
    ];
  }

  base.coord.ccir = {
    pir: 'Kur ir kokio dydžio priešas? Ar naudoja UAV? Kada pradės veiksmus?',
    ffir: 'Prarasta grandis; amunicija GELTONA; ryšio nėra ilgiau nei 30 min.',
    eefi: 'Įsakymas, dažniai, slaptažodžiai, BVG ir pozicijų vietos.'
  };
  return base;
}

export const TIME_PRESETS = ['WARNO', 'Backbrief KV', 'Įsakymo skelbimas', 'Treniruotės', 'PCC / PCI', 'Išvykimas', 'Pozicijos užimtos (NVK)', 'H valanda', 'Ryšio patikra', 'Naktinis režimas', 'Saulėlydis', 'Užduoties riba'];

export const INVENTORY_CATEGORIES = {
  I: 'I klasė – maistas, vanduo',
  II: 'II klasė – apranga, ekipuotė',
  III: 'III klasė – kuras',
  IV: 'IV klasė – fortifikacija',
  V: 'V klasė – šaudmenys',
  MED: 'Medicina',
  RYS: 'Ryšiai',
  KT: 'Kita'
};

export const DEFAULT_INVENTORY = [
  { name: 'Vanduo', cat: 'I', unit: 'l', total: 0 },
  { name: 'Sausas davinys', cat: 'I', unit: 'vnt', total: 0 },
  { name: '5,56 mm šoviniai', cat: 'V', unit: 'vnt', total: 0 },
  { name: '7,62 mm juostos', cat: 'V', unit: 'vnt', total: 0 },
  { name: 'Dūmų granatos', cat: 'V', unit: 'vnt', total: 0 },
  { name: 'Signalinės raketos', cat: 'V', unit: 'vnt', total: 0 },
  { name: 'NVG', cat: 'II', unit: 'vnt', total: 0 },
  { name: 'Radijo stotys', cat: 'RYS', unit: 'vnt', total: 0 },
  { name: 'Baterijos', cat: 'RYS', unit: 'vnt', total: 0 },
  { name: 'PMP paketai', cat: 'MED', unit: 'vnt', total: 0 },
  { name: 'Turnikėtai', cat: 'MED', unit: 'vnt', total: 0 }
];

export const PERSONNEL_STATUS = {
  OK: { label: 'Kovingas', color: 'var(--ok)' },
  WIA: { label: 'Sužeistas (WIA)', color: 'var(--warn)' },
  KIA: { label: 'Žuvęs (KIA)', color: 'var(--bad)' },
  MIA: { label: 'Dingęs (MIA)', color: 'var(--bad)' },
  OUT: { label: 'Nedalyvauja', color: 'var(--muted)' }
};

export function ceColor(pct) {
  if (pct >= 80) return 'ŽALIA';
  if (pct >= 60) return 'GELTONA';
  if (pct >= 40) return 'RAUDONA';
  return 'JUODA';
}

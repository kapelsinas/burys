// Rolės, pareigos ir misijų šablonai.
import { phasesFromDrill, defaultGroups } from './eigos.js';
import { randomId } from './crypto.js';

export const ROLES = {
  BV: { label: 'Būrio vadas', short: 'BV', editor: true },
  BVP: { label: 'Būrio vado pav. / būrininkas', short: 'BVP', editor: true },
  RYS: { label: 'Būrio ryšininkas', short: 'RYŠ', editor: true },
  PAR: { label: 'Būrio paramedikas', short: 'PAR' },
  SKV: { label: 'Skyriaus vadas', short: 'SV', editor: true },
  GV: { label: 'Vyr. šaulys / grandies vadas', short: 'VŠ' },
  KS: { label: 'Kulkosvaidininkas', short: 'K' },
  KSP: { label: 'Kulkosvaidininko padėjėjas', short: 'KP' },
  GS: { label: 'Granatsvaidininkas', short: 'G' },
  GSP: { label: 'Granatsvaidininko padėjėjas', short: 'GP', like: 'GS' },
  TS: { label: 'Taiklusis šaulys', short: 'TŠ' },
  SG: { label: 'Šaulys gelbėtojas', short: 'ŠG' },
  DR: { label: 'Drono operatorius', short: 'DRO', like: 'S' },
  S: { label: 'Karys (šaulys)', short: 'Š' },
  KT: { label: 'Kita', short: '–' }
};

export const ROLE_ORDER = ['BV', 'BVP', 'RYS', 'PAR', 'SKV', 'GV', 'KS', 'KSP', 'GS', 'GSP', 'TS', 'SG', 'DR', 'S', 'KT'];

// Pareigos – pagal kario atmintinę „Būrio karių pareigybės“ („Jėga vienybėje“, LKA JKVM, 2025-06-06)
export const DUTIES_SOURCE = 'Kario atmintinė „Būrio karių pareigybės“ (LKA JKVM, 2025-06-06)';
const SOLDIER = [
  'Nuolat turiu sukomplektuotą ir tvarkingą ekipuotę, įrangą ir puikiai veikiantį ginklą.',
  'Maksimaliai efektyviai išnaudoju turimą ginkluotę, įrangą, žinias ir įgūdžius, kad įgyvendinčiau skyriaus vado nurodymus ar įsakymus.',
  'Tiesiogiai atsakau už visas man patikėtas priemones, įrangą ir ginklus.',
  'Moku naudotis visa skyriuje esančia įranga ir ginkluote; esu pasiruošęs perimti pagrindinius skyriaus ginklus.',
  'Tinkamai įsirengiu pagrindinę ir atsarginę ugniavietę pagal maskuotės ir saugumo reikalavimus; savo pozicijose sudarau ugnies kortelę.',
  'Esu pasiruošęs suteikti pagalbą sau ir kitiems skyriaus kariams.',
  'Rodau tinkamą iniciatyvą. Esu neatsiejama skyriaus ir būrio dalis.'
];

export const DUTIES = {
  BV: [
    'Atsakau už viską, kas įvyksta arba neįvyksta būryje.',
    'Mano prioritetai: 1) užduotis (Mission); 2) būrys ir kariai (Man) – karinis (pasi)rengimas, fizinis pasiruošimas, moralė ir kolektyvo dvasia; 3) aš pats (Me).',
    'Būnu ten, iš kur geriausiai galiu priimti tinkamus sprendimus.',
    'Puikiai išmanau būrio ginkluotę, įrangą, taktiką.',
    'Skirstau užduotis skyrių vadams; mūšio metu tiesiogiai vadovauju skyrių vadams ir priskirtiems padaliniams.',
    'Asmeniškai vadovauju užduočiai, jei ją vykdo daugiau nei vienas skyrius.',
    'Operacijų metu nurodau skyrių ir pagrindinių ginklų pozicijas, nuolat užtikrinu 360° saugą / gynybą.',
    'Gynyboje braižau būrio gynybos pozicijų ugnies schemą.',
    'Užtikrinu informacijos kaitą su kuopa / TOC / gretimais padaliniais per būrio ryšininką.',
    'Vykdau PCC (Pre Combat Check).'
  ],
  BVP: [
    'Seku mūšį, esu pasiruošęs perimti vadovavimą (reorganizacijos / konsolidacijos metu).',
    'Vykdau būrio reorganizaciją (nuolat, esant poreikiui).',
    'Visada pasiruošęs (kartu su vyr. šauliais) užimti / pakeisti patrulio bazę, kad BV su skyrių vadais galėtų ruoštis esminei užduočiai. Rekognoskuotės grupė, PB įrengimas, ugnies schema ir gynybos planas BV tvirtinimui – mano atsakomybė.',
    'Esminės fazės metu (BV kitaip nenurodžius) remiu būrį turimomis NU priemonėmis, seku mūšio eigą ir būrio statusą, esant poreikiui organizuoju evakuaciją ir papildymą.',
    'Skirstau darbus skyrių vyr. šauliams ir paramedikui (tiesiogiai su jais dirbu).',
    'Planuoju įsakymo 4 dalį („APRŪPINIMAS“), įskaitant sužeistųjų ir belaisvių evakuaciją.',
    'Užtikrinu, kad skyriai gautų visas reikiamas priemones; nuolat turiu aprūpinimo rezervą arba planą, kaip papildomai aprūpinti skyrių ar grandį.',
    'Atsakau už karių individualų pasirengimą; užtikrinu rutiną ir drausmę būryje.',
    'Su paramediku dažnai vaikštau per pozicijas, rūpinuosi karių sveikata ir morale.',
    'Vykdau PCI (Pre Combat Inspection).'
  ],
  RYS: [
    'Užtikrinu tinkamą ryšį tarp būrio vado ir skyrių, bei tarp būrio ir kuopos / TOC.',
    'Nuolat prižiūriu būrio ryšio priemones.',
    'Rengiu ir skelbiu (jei BV nenurodo kitaip) įsakymo 5 dalį („VADOVAVIMAS IR RYŠIAI“), įskaitant sužeistųjų ir belaisvių evakuaciją. Vadovavimo grandinę ir vado vietą operacijos metu palieku BV.',
    'Nuolat esu pasiruošęs pildyti ir siųsti reikiamus raportus.',
    'Užtikrinu radijo procedūrų laikymąsi būrio tinkle.',
    'Nuolat esu šalia būrio vado, pasiruošęs jam padėti ir užtikrinti jo saugą.'
  ],
  PAR: [
    'Būrio sužeistųjų surinkimo taške (ar kitoje vietoje) esu pasiruošęs suteikti reikiamą MED pagalbą.',
    'Puikiai išmanau turimas MED priemones ir kaip jas tinkamai panaudoti; esu pasiruošęs naudoti parankines priemones.',
    'Esu pasiruošęs organizuoti sužeistojo evakuaciją.',
    'Nuolat esu šalia būrio vado pavaduotojo, vykdau jo nurodymus ir padedu jam (pvz. aprūpinimo klausimais).',
    'Nuolat seku ir rūpinuosi karių sveikata ir morale.'
  ],
  SKV: [
    'Atsakau už viską, kas įvyksta arba neįvyksta skyriuje.',
    'Vadovauju skyriui operacijų metu; užtikrinu, kad visos man ar skyriui patikėtos užduotys būtų įvykdytos tinkamai ir laiku.',
    'Puikiai išmanau skyriaus ginkluotę, įrangą ir taktiką; profesionaliai ruošiu savo skyrių.',
    'Nuolat raportuoju vadui, teikiu savo vertinimą ir siūlymus.',
    'Atsakau už skyriaus karių karinį ir fizinį pasirengimą, jų moralę ir drausmę.',
    'Visada žinau, kur mano kariai ir kokias užduotis vykdo.',
    'Padedu būrio vadui ruošti įsakymus operacijoms; esant reikalui, esu pasiruošęs perimti BV arba BVP pareigas.',
    'Gynyboje braižau skyriaus gynybos pozicijų ugnies schemą.',
    'Vykdau PCC (Pre Combat Check).'
  ],
  GV: [
    'Esu skyriaus vado „dešinioji ranka“, pasiruošęs bet kada perimti vadovavimą.',
    'Atsakau už skyriaus ginkluotės, įrangos ir ekipuotės priežiūrą.',
    'Vykdau patrulio bazės rekognoskuotę kartu su būrininku ir kitais vyr. šauliais.',
    'Padedu skyriaus vadui užtikrinti 360° saugą visų operacijų metu.',
    'Dažniausiai vadovauju skyriaus paramai.',
    'Užtikrinu maskuotės ir drausmės reikalavimų laikymąsi skyriuje.',
    'Visada žinau personalo, įrangos ir šaudmenų skaičių skyriuje.',
    'Nuolat vykdau PCI (Pre Combat Inspection).'
  ],
  KS: ['Užtikrinu kulkosvaidžio ugnį paskirtame sektoriuje; prižiūriu ginklą, juostas, atsarginį vamzdį.', ...SOLDIER],
  KSP: ['Padedu kulkosvaidininkui: juostos, vamzdžio keitimas, stebėjimas; jam iškritus – perimu ginklą.', ...SOLDIER],
  GS: ['Naikinu šarvuotus ir sustiprintus taikinius; žinau užnugario pavojaus zoną ir įspėju prieš šūvį.', ...SOLDIER],
  GSP: ['Nešu ir paduodu šūvius granatsvaidininkui, stebiu taikinius ir užnugario zoną; jam iškritus – perimu ginklą.', ...SOLDIER],
  TS: ['Naikinu svarbius taikinius (vadai, kulkosvaidininkai) dideliu atstumu; stebiu ir pranešu apie priešą.', ...SOLDIER],
  SG: ['Teikiu pirmąją pagalbą skyriuje, padedu nugabenti sužeistąjį į surinkimo tašką; turiu gelbėtojo MED krepšį.', ...SOLDIER],
  DR: ['Valdau droną: žvalgau ir stebiu skyriaus vado nurodytą rajoną, pranešu SALUTE; saugau droną ir baterijas, laikausi maskuotės.', ...SOLDIER],
  S: SOLDIER,
  KT: ['Pareigas nurodo vadas.']
};

export const CHECKLISTS = {
  ALL: ['Ginklas švarus, užtaisai, dėtuvės', 'Šalmas, liemenė, akiniai', 'PMP paketas ir skarelė', 'Vanduo (NMK 2 l)', 'Žibintuvėlis su raudonu filtru', 'Asmeninis žemėlapis, kompasas', 'Žinau: uždavinį, slaptažodį, CCP vietą, PACE', 'Nereikalingi daiktai palikti (telefonas – tylus)'],
  BVP: ['Amunicijos išdavimo sąrašas', 'Aprūpinimo rezervas pas BVP', 'Belaisvių priemonės (raištis, maišai)', 'Personalo sąrašas ir statusai'],
  PAR: ['MED krepšys patikrintas ir supakuotas pačiam', 'Turnikėtai, spaudžiamieji tvarsčiai, žirklės', 'Pirštinės (kelios poros), markeris, kortelės', 'Šilumą sauganti antklodė', 'Žinau: CCP ir atsarginės CCP vietas'],
  RYS: ['Stotys įkrautos, atsarginės baterijos', 'Dažniai ir šaukiniai užrašyti', 'Ryšio patikra su kuopa atlikta'],
  SKV: ['Skyriaus įsakymas paskelbtas', 'Grandys ir sektoriai paskirti', 'PCC atliktas', 'Backbrief BV atliktas'],
  GV: ['PCI atliktas', 'Žinau personalo, įrangos ir šaudmenų skaičių skyriuje', 'Maskuotė ir drausmė patikrinta'],
  BV: ['PCC atliktas', 'Ugnies schema (gynyboje) nubraižyta', 'Ryšys su kuopa per RYŠ patikrintas'],
  DR: ['Dronas ir pultas įkrauti, atsarginės baterijos', 'Žinau stebėjimo rajoną ir aukščio apribojimus'],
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

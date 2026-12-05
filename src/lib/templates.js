// Rolės, pareigos ir misijų šablonai.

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

// tasks raktai: s1, s2, s3 (skyriai), BVP, PAR, RYS (rolės)
export function missionTemplate(type) {
  const base = {
    type,
    title: '',
    dtg: '',
    refs: '',
    maps: '',
    task: '',
    intent: { purpose: '', keyTasks: ['', '', ''], endState: { own: '', eny: '', terrain: '', civ: '' } },
    situation: { weather: '', terrain: '', enemy: '', enemyCOA: '', friendly: '', higherTask: '', higherIntent: '', neighbours: '' },
    phases: [],
    times: [],
    coord: { ccir: { pir: '', ffir: '', eefi: '' }, security: '', actionsOn: [], restrictions: '', abort: '', other: '' },
    sustainment: { concept: '', water: '', food: '', ammo: '', med: '', cas: '', pow: '', other: '' },
    summary: ''
  };

  if (type === 'gynyba') {
    base.phases = [
      { id: 'p1', name: 'Pasiruošimas ir pozicijų užėmimas', start: 'Nuo įsakymo paskelbimo', end: 'Pozicijos užimtos, raportas KV', enemy: 'UAV žvalgyba, stebėjimas, vietinių klausinėjimas.', ...T('Treniruotės, PCC/PCI, apsirūpinimas. Atvykus – rekognoskuotė, skyriai užima sektorius, iškelia SP 100–150 m priekyje, įrengia ir maskuoja pozicijas, pildo sektorių korteles.', { s1: 'Užimti sektorių, iškelti SP1, sektorių kortelės.', s2: 'Užimti sektorių, iškelti SP2, sektorių kortelės.', s3: 'Užimti sektorių, iškelti SP3; dalis – būrio rezervas prie BVG.', BVP: 'Įrengti BVG ir CCP, amunicijos išdavimas, SP keitimo grafikas.', PAR: 'Su BVP įrengti CCP ir atsarginę CCP, apeiti skyrius – visi žino kelią į CCP.', RYS: 'Ryšio patikra su kuopa, stotys SP postams.' }), fires: 'NU taikiniai registruojami per KV.', engineer: 'Savo pajėgomis – pozicijos su parapetu.', myLocation: 'Rekognoskuotėje, po to BVG.' },
      { id: 'p2', name: 'Gynybos vykdymas', start: 'Pozicijos užimtos', end: 'Užduoties riba arba KV įsakymas', enemy: 'Infiltracija mažomis grupėmis, puolimas sutemstant su KS parama.', ...T('Skyriai laiko sektorius, 1/3 stebi, 2/3 ilsisi ir tobulina pozicijas. SP keitimas kas 2 val. Pastebėjus priešą – SALUTE, priešas naikinamas ugnies sektoriuose. Rezervas sustiprina puolamą sektorių.', { s1: 'Laikyti sektorių, būti pasirengus priimti rezervą.', s2: 'Laikyti sektorių, remti kaimyną ugnimi per sektoriaus ribą.', s3: 'Laikyti sektorių; rezervas – sustiprinti bet kurį sektorių BV komanda.', BVP: 'Patrulis tarp sektorių kas valandą, amunicijos papildymas.', PAR: 'Budėti CCP, kas valandą su BVP apeiti pozicijas (sveikata, morale).', RYS: 'Ryšio patikros, radijo tyla iki kontakto.' }), fires: 'NU pagal poreikį per KV.', engineer: 'Nėra.', myLocation: 'BVG, kontakto metu – už puolamo skyriaus.' },
      { id: 'p3', name: 'Atsitraukimas / grįžimas', start: 'KV įsakymas', end: 'Būrys NIV', enemy: 'Stebėjimas, nuostolių papildymas.', ...T('Reorganizacija, SITREP, SP surinkimas, pozicijų sutvarkymas, žygis į NIV.', { BVP: 'Personalo ir amunicijos ataskaita (SITREP F).', PAR: 'Nuostoliai BVP, apžiūrėti visus karius.' }), fires: '', engineer: '', myLocation: 'Būrio priekyje.' }
    ];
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
    base.phases = [
      { id: 'p1', name: 'Pasiruošimas ir žygis į ATT PSN', start: 'Nuo įsakymo paskelbimo', end: 'Būrys ATT PSN', enemy: 'Patruliai, stebėjimas.', ...T('Treniruotės (judesys ir ugnis, perėja, valymas), PCC/PCI. Žygis voroje, priekinė ir galinė sauga.', { s1: 'Priekinė sauga žygio metu.', s2: 'Žygis paskui 1 sk.', s3: 'Galinė sauga.', BVP: 'Amunicijos išdavimas, BVP žygio gale.', PAR: 'Žygio gale su BVP, MED krepšys paruoštas.', RYS: 'Ryšio patikra prieš išvykimą.' }), fires: 'NU taikiniai OBJ ir prieigose suplanuoti.', engineer: 'Būti pasirengus įrengti perėją.', myLocation: 'Voros priekinėje dalyje.' },
      { id: 'p2', name: 'Ataka nuo LD', start: 'H val. kertant LD', end: 'Šturmo grupė pasiekė OBJ', enemy: 'Ugnis iš OBJ, galima kontrataka.', ...T('Paramos grupė užima poziciją ir prislopina OBJ. Šturmo grupė judesiu ir ugnimi artėja prie OBJ. Ugnis perkeliama signalu.', { s1: 'Šturmo grupė – judesiu ir ugnimi į OBJ.', s2: 'Paramos grupė – prislopinti OBJ, perkelti ugnį signalu.', s3: 'Rezervas už šturmo grupės, pasirengęs perimti šturmą.', BVP: 'Su rezervu, amunicijos papildymas.', PAR: 'Atsarginė CCP už LD, pasirengęs priimti sužeistuosius.', RYS: 'Ryšys su KV, ugnies iškvietimas.' }), fires: 'NU į OBJ iki H, perkėlimas signalu.', engineer: 'Perėja per kliūtis šturmo kryptimi.', myLocation: 'Už šturmo grupės.' },
      { id: 'p3', name: 'Objekto užėmimas ir valymas', start: 'Šturmo grupė OBJ', end: 'OBJ išvalytas', enemy: 'Pasipriešinimas OBJ, atsitraukimas.', ...T('Valymas, belaisvių ir dokumentų surinkimas, sužeistųjų evakuacija.', { s1: 'Išvalyti OBJ.', s2: 'Persikelti į OBJ, užimti sektorių.', s3: 'Užimti sektorių, belaisviai.', BVP: 'Belaisviai, LACE surinkimas.', PAR: 'Sužeistieji į CCP, MEDEVAC.' }), fires: 'Ugnis už OBJ priešo atsitraukimo keliuose.', engineer: '', myLocation: 'OBJ.' },
      { id: 'p4', name: 'Greita gynyba ir reorganizacija', start: 'OBJ išvalytas', end: 'Gynyba įrengta, SITREP KV', enemy: 'Kontrataka.', ...T('Užimti sektorius, LACE ataskaitos, amunicijos perskirstymas, pasiruošti kontratakai.', { s1: 'Sektorius pagal schemą.', s2: 'Sektorius pagal schemą.', s3: 'Sektorius / rezervas.', BVP: 'LACE, papildymas.', PAR: 'Sužeistųjų būklė, MEDEVAC.', RYS: 'SITREP KV.' }), fires: 'NU taikiniai kontratakos keliuose.', engineer: '', myLocation: 'Gynybos centre.' }
    ];
    base.coord.actionsOn = [
      { situation: 'Kontaktas žygio metu', action: 'Kontaktuojanti grandis ugnis atgal, BV sprendžia: apeiti ar pulti.' },
      { situation: 'Kontaktas prieš LD', action: 'Užimti gynybą vietoje, pranešti KV, laukti sprendimo.' },
      { situation: 'Kliūtis (vielos, minos)', action: 'Sustoti, pranešti, įrengti perėją dengiant ugnimi.' },
      { situation: 'Sužeistasis šturmo metu', action: 'Šturmas tęsiamas, sužeistąjį tvarko SG, po to – CCP.' },
      { situation: 'Priešo kontrataka', action: 'Greita gynyba, NU į kontratakos kelią, rezervas BV komanda.' }
    ];
  }

  if (type === 'pasala') {
    base.phases = [
      { id: 'p1', name: 'Pasiruošimas ir žygis į ORP', start: 'Nuo įsakymo paskelbimo', end: 'Būrys ORP (paskutinis susitelkimo taškas)', enemy: 'Patruliai, stebėjimas.', ...T('Treniruotės (iniciavimas, ugnies perkėlimas, kratymas, atsitraukimas), PCC/PCI. Slaptas žygis į ORP, apsauga ORP.', { s1: 'Naikinimo grupė.', s2: 'Paramos grupė.', s3: 'Apsaugos grupės (Š ir P).', BVP: 'ORP apsauga ir valdymas vadui išėjus.', PAR: 'ORP, MED krepšys.', RYS: 'Radijo tyla, ryšio patikra ORP.' }), fires: 'NU taikiniai atsitraukimo kelyje.', engineer: '', myLocation: 'Voros priekyje.' },
      { id: 'p2', name: 'Pasalos vietos žvalgyba ir užėmimas', start: 'Išvykimas iš ORP', end: 'Visos grupės pozicijose', enemy: 'Judėjimas keliu, galimi priekiniai žvalgai.', ...T('Vado žvalgyba: naikinimo zona, ribos, grupių vietos. Pirmos išstatomos apsaugos grupės, tada paramos ir naikinimo grupės. Ribos (kairė/dešinė) pažymimos.', { s1: 'Užimti naikinimo grupės poziciją, ribos pažymėtos.', s2: 'Užimti paramos poziciją, KS sektoriai.', s3: 'Apsaugos grupės Š ir P – perspėti apie priešą (signalas).', BVP: 'Lieka ORP, saugo kuprines.', PAR: 'ORP / CCP.' }), fires: '', engineer: 'Minos / sprogstamieji užtaisai, jei leidžiama.', myLocation: 'Prie naikinimo grupės, iniciavimo vietoje.' },
      { id: 'p3', name: 'Pasalos vykdymas', start: 'Priešas naikinimo zonoje', end: 'Kratymas baigtas', enemy: 'Pasipriešinimas, bandymas išsiveržti.', ...T('Iniciavimas BV (šūvis / mina). Visa ugnis į naikinimo zoną. Ugnies nutraukimas ir perkėlimas signalu. Kratymo grupė patikrina zoną: belaisviai, dokumentai, ginklai.', { s1: 'Ugnis į naikinimo zoną, po signalo – kratymas.', s2: 'Ugnis į zoną, po signalo – perkelti už zonos.', s3: 'Neleisti priešui ateiti iš flangų, pranešti.', PAR: 'Pasirengęs priimti sužeistuosius ORP.' }), fires: 'NU į atsitraukimo kelius.', engineer: '', myLocation: 'Iniciavimo vietoje.' },
      { id: 'p4', name: 'Atsitraukimas ir reorganizacija', start: 'Signalas atsitraukti', end: 'Būrys ORP, LACE BV', enemy: 'Persekiojimas.', ...T('Atsitraukimas atvirkštine tvarka: naikinimo, paramos, apsaugos grupės. ORP – skaičiuotė, LACE, žygis atgal.', { s1: 'Atsitraukia pirmi.', s2: 'Atsitraukia po naikinimo grupės.', s3: 'Atsitraukia paskutiniai, dengia.', BVP: 'Skaičiuotė ORP, LACE.', PAR: 'Sužeistieji, MEDEVAC.' }), fires: 'NU persekiojimo kelyje.', engineer: '', myLocation: 'ORP.' }
    ];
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

export const FEATURE_KINDS = {
  AO: { label: 'OR riba', color: '#111111' },
  OBJ: { label: 'Objektas', color: '#b3261e' },
  ENY: { label: 'Priešas', color: '#d32f2f' },
  BVG: { label: 'BVG', color: '#1565c0' },
  CCP: { label: 'CCP', color: '#2e7d32' },
  SP: { label: 'Stebėjimo postas', color: '#6a1b9a' },
  NU: { label: 'NU taikinys', color: '#ef6c00' },
  ATT: { label: 'ATT PSN / LD', color: '#00838f' },
  ORP: { label: 'ORP / susitelkimas', color: '#5d4037' },
  RP: { label: 'Kontrolinis taškas', color: '#455a64' },
  KT: { label: 'Kita', color: '#37474f' }
};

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

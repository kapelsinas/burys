// Būrio vado kovinio įsakymo struktūra pagal LKA formą (FCORD):
// antraštė → ĮVADAS → orų, vietovės, civilių analizė → 1–5 punktai → vykdymo apibendrinimas → patvirtinimas.
// Ta pati schema piešia redaktorių, peržiūrą ir tekstą (Signal / spausdinimui).

// k – kelias misijos objekte; t – tipas: line | ml | fc (faktas + išvada) | special
// help – ką rašyti; ex – pavyzdys (rodomas kaip užuomina lauke)
export const ORDER = [
  {
    id: 'antraste',
    title: 'Antraštė',
    items: [
      { k: 'title', l: 'Operacijos pavadinimas', ex: 'ALGIRDAS', t: 'line' },
      { k: 'orderNo', l: 'Įsakymo Nr.', ex: '001', t: 'line' },
      { k: 'dtg', l: 'Data (DTG)', ex: '26 1500C RGS 26', t: 'line', dtg: true },
      { k: 'hq', l: 'Vadavietės (BVG) vieta', ex: '35U LA 8091 3058', t: 'line', coord: true },
      { k: 'copyNo', l: 'Egz. Nr. / iš', ex: '1 iš 3', t: 'line' },
      { k: 'regNo', l: 'Registracijos Nr.', t: 'line' }
    ]
  },
  {
    id: 'ivadas',
    title: 'Įvadas',
    items: [
      { k: 'intro.motivation', l: '1) Motyvacija', help: '1–2 sakiniai, kodėl užduotis svarbi. Be patoso.', ex: 'Nuo mūsų priklauso, ar kuopa galės tęsti puolimą.', t: 'ml' },
      { k: 'intro.security', l: '2) Saugumas', help: 'Kas daroma, jei užpuola įsakymo metu.', ex: 'Užpuolus – visi į pozicijas, BVP sunaikina maketą.', t: 'ml' },
      { k: 'intro.seating', l: '3) Susėdimo planas', help: 'Skyrių vadai sėdi taip, kaip bus rikiuotėje; už jų – grandžių vadai.', ex: 'Pirmoje eilėje SKV (1 sk. kairėje), už jų GV.', t: 'ml' },
      { k: 'refs', l: '4) Žemėlapiai ir nuorodos', help: 'Žemėlapio mastelis, lapas; aukštesnio vado įsakymas.', ex: '1:25 000 GSŽP. Nuoroda: I MPK KI Nr. 1 „ARŠUS VILKAS“.', t: 'ml' },
      { k: 'intro.orient', l: '5) Suorientavimas (OBTF)', help: 'Orient – šiaurė, mastelis. Box – OR ribos. Trace – maršrutas iki objekto. Familiarize – orientyrai.', ex: 'Šiaurė ten. Mes čia. OR ribos – keliai X ir Y. Judame miško keliuku iki kalvos – OBJ.', t: 'ml' },
      { k: 'intro.model', l: '6) Maketas', help: 'Pristato jį daręs karys: legenda, spalvos, ženklai.', ex: 'Mėlyna – savi, raudona – priešas, siūlai – ribos.', t: 'ml' },
      { k: 'taskOrg', l: 'Vykdymo organizacinė struktūra', help: 'Kas priskirta ir atskirta, santykis (OPCOM, OPCON, TACOM, TACON). Kas pagrindinis veiksnys (PV), kas remiantys (RV).', ex: 'Priskirta: KS grandis iš kuopos (OPCON). PV – 1 sk., RV1 – 2 sk., RV2 – 3 sk. (rezervas).', t: 'ml' }
    ]
  },
  {
    id: 'orai',
    title: 'Orų analizė',
    note: 'Kiekvienam faktui – išvada: kaip veikia mus ir priešą.',
    items: [
      { k: 'weather.period', l: 'Laikotarpis', t: 'fc', ex: ['26 0600C–27 0600C RGS 26', ''] },
      { k: 'weather.sun', l: 'Saulė teka / leidžiasi', t: 'fc', ex: ['0710 / 1905', 'Puolimą baigti iki 1905, po to – NMP.'] },
      { k: 'weather.temp', l: 'Temperatūra (diena / naktis)', t: 'fc', ex: ['+14 / +5 °C', 'Naktį reikia šiltų drabužių.'] },
      { k: 'weather.clouds', l: 'Debesuotumas / mėnulis', t: 'fc', ex: ['Debesuota / jaunatis', 'Tamsi naktis – palanku slaptam priartėjimui.'] },
      { k: 'weather.wind', l: 'Vėjas', t: 'fc', ex: ['4 m/s iš PV', 'Dūmus mesti PV pusėje.'] },
      { k: 'weather.humidity', l: 'Drėgnumas', t: 'fc', ex: ['80 %', 'Rasa, slidūs šlaitai.'] },
      { k: 'weather.visibility', l: 'Matomumas', t: 'fc', ex: ['5 km', 'Priartėti priedangoje.'] },
      { k: 'weather.precip', l: 'Krituliai', t: 'fc', ex: ['Naktį lietus', 'Pravažumas mažėja.'] },
      { k: 'weather.summary', l: 'IŠVADA', t: 'ml', ex: 'Orai esminės įtakos neturi, saulėlydis riboja puolimo trukmę.' }
    ]
  },
  {
    id: 'vietove',
    title: 'Vietovės analizė (OAKOC)',
    note: 'Faktai ir išvados: kaip išnaudosime mes ir kaip priešas.',
    items: [
      { k: 'terrain.size', l: 'OR ir IR matmenys', t: 'line', ex: 'OR 2 × 3 km, IR 4 × 5 km' },
      { k: 'terrain.obstacles', l: 'Kliūtys', t: 'fc', ex: ['Pelkė į V nuo OBJ', 'Priešas iš ten neatsitrauks, mes apeisime iš Š.'] },
      { k: 'terrain.avenues', l: 'Priartėjimo keliai', t: 'fc', ex: ['PK1 – miško keliukas, iki būrio, voroje, ~3 km/h', 'Juo judėsime į LD.'] },
      { k: 'terrain.key', l: 'Svarbi vietovė (K1, K2…)', t: 'fc', ex: ['K2 – kalvelė 200 m nuo OBJ', 'Užėmę – turime paramos poziciją.'] },
      { k: 'terrain.observation', l: 'Stebėjimas ir šaudymo sektoriai', t: 'fc', ex: ['Nuo K2 atviras laukas iki OBJ, 300 m', 'KS iš K2 dengia visą šturmą.'] },
      { k: 'terrain.cover', l: 'Priedanga ir maskuotė', t: 'fc', ex: ['Griovys palei kelią iki 100 m nuo OBJ', 'Juo artėja šturmo grupė.'] },
      { k: 'terrain.summary', l: 'IŠVADA', t: 'ml' }
    ]
  },
  {
    id: 'civiliai',
    title: 'Civilių analizė (ASCOPE)',
    items: [
      { k: 'civ.A', l: 'A – vietos', t: 'fc', ex: ['Bažnyčia 1 km į R', 'Nešaudyti.'] },
      { k: 'civ.S', l: 'S – struktūros', t: 'fc', ex: ['Tiltas per upę', 'Nesunaikinti – reikės kuopai.'] },
      { k: 'civ.C', l: 'C – galimybės', t: 'fc', ex: ['Kaimo ligoninė veikia', 'Galima civilių evakuacija.'] },
      { k: 'civ.O', l: 'O – organizacijos', t: 'fc', ex: ['Raudonasis Kryžius', 'Nekliudyti.'] },
      { k: 'civ.P', l: 'P – žmonės', t: 'fc', ex: ['Kaime ~50 gyventojų', 'Dalis palanki priešui – EEFI.'] },
      { k: 'civ.E', l: 'E – įvykiai', t: 'fc', ex: ['Sekmadienį turgus', 'Daugiau žmonių kelyje.'] }
    ]
  },
  {
    id: 'situacija',
    num: '1.',
    title: 'SITUACIJA',
    note: 'Priešą ir aukštesnius vadus – nuo 2 lygių aukščiau prie 1 lygio. Aukštesnių vadų tekstą – pažodžiui.',
    items: [
      {
        sub: 'a.',
        title: 'Priešiškos pajėgos',
        items: [
          { k: 'situation.enemy', l: 'Bendra situacija', t: 'ml', ex: 'Oranžiniai prasiskverbė į LR, sustabdyti ir pereina prie gynybos.' },
          { k: 'situation.enemyDisp', l: 'Išsidėstymas', t: 'ml', ex: 'Sustiprintas skyrius K3 (OBJ ALGIRDAS).' },
          { k: 'situation.enemyHigher2', l: '2 lygiais aukštesnio PRŠ sumanymas', t: 'ml', help: 'Priešo bataliono planas, iki 5 sakinių.' },
          { k: 'situation.enemyHigher1', l: '1 lygiu aukštesnio PRŠ sumanymas', t: 'ml', help: 'Priešo kuopos planas, iki 5 sakinių.' },
          { k: 'situation.enemyStrength', l: 'Pajėgumas', t: 'ml', help: 'Dydis, tipas, ginkluotė, technika; ME ir SE.', ex: '~10 karių, 1 PKM, 1 RPG, BMP 500 m už OBJ.' },
          { k: 'situation.enemyCap', l: 'Galimybės', t: 'ml', ex: 'Ginsis iki 2 val. Per 30 min. gali atvykti BMP.' },
          { k: 'situation.enemyCOA', l: 'Priešo TVEV', t: 'ml', help: 'Tikslas, užduotys, GR ir vykdymas fazėmis (ant schemos).', ex: 'I – stebi prieigas; II – ugnimi stabdo; III – kontratakuoja BMP arba atsitraukia.' },
          { k: 'situation.hvt', l: 'Aukštos vertės taikiniai (HVT)', t: 'ml', ex: '1. PKM. 2. Priešo vadas. 3. BMP.' }
        ]
      },
      {
        sub: 'b.',
        title: 'Draugiškos pajėgos',
        items: [
          { k: 'situation.bn', l: '2 lygiais aukštesnio vado (bataliono) sumanymas', t: 'ml', help: 'Uždavinys ir ketinimas – pažodžiui.' },
          { k: 'situation.higherTask', l: '1 lygiu aukštesnio vado (kuopos) uždavinys', t: 'ml', help: 'Pažodžiui.', ex: '1 kp H val. puola ir sunaikina priešą K1–K3, kad bn galėtų tęsti puolimą.' },
          { k: 'situation.higherIntent', l: 'Kuopos vado ketinimas ir GR', t: 'ml', help: 'Tikslas, pagrindinės užduotys, GR: OWN, ENY, vietovė, civiliai.' },
          { k: 'situation.friendly', l: 'Kuopos vykdymo organizacija', t: 'ml', ex: 'PV – 1 būrys: užima OBJ. RV1 – 2 būrys: parama ugnimi iš K2.' },
          { k: 'situation.coManeuver', l: 'Kuopos vado sumanymas / manevras', t: 'ml', ex: 'I – žygis, II – puolimas, III – įsitvirtinimas.' },
          { k: 'situation.coSupport', l: 'Kuopos žvalgymo, NU ir inžinerinės paramos sumanymai', t: 'ml', ex: 'Minosvaidžių būrys H–5 min. apšaudo OBJ.' },
          { k: 'situation.neighbours', l: 'Kaimyniniai padaliniai (Š, R, P, V)', t: 'ml', ex: 'Š – 2 būrys, P – 3 būrys, R, V – nėra.' }
        ]
      }
    ]
  },
  {
    id: 'uzdavinys',
    num: '2.',
    title: 'UŽDAVINYS',
    note: 'Vienas sakinys: KAS, KĄ (veiksmas + efektas), KUR, KADA, KODĖL. Kartojamas du kartus.',
    items: [{ t: 'task5' }]
  },
  {
    id: 'vykdymas',
    num: '3.',
    title: 'VYKDYMAS',
    items: [
      {
        sub: 'a.',
        title: 'Ketinimas',
        items: [
          { k: 'intent.purpose', l: 'Tikslas', t: 'ml', ex: 'Sunaikinti priešą OBJ ir sudaryti sąlygas kuopai tęsti puolimą.' },
          { t: 'keyTasks' },
          { k: 'intent.endState.own', l: 'GR – OWN', t: 'line', ex: 'Būrys užėmęs OBJ, kovingas.' },
          { k: 'intent.endState.eny', l: 'GR – ENY', t: 'line', ex: 'Priešas OBJ sunaikintas.' },
          { k: 'intent.endState.terrain', l: 'GR – vietovė', t: 'line', ex: 'OBJ kontroliuojamas.' },
          { k: 'intent.endState.civ', l: 'GR – civiliai', t: 'line', ex: 'Nenukentėjo.' }
        ]
      },
      { sub: 'b.', title: 'Sumanymas / manevras fazėmis', items: [{ t: 'phases' }, { k: 'exec.cbrn', l: 'CBRN apsauga', t: 'line', ex: 'Dujokaukės prie savęs.' }, { k: 'exec.air', l: 'Oro apsauga', t: 'line', ex: 'Pastebėjus droną – sustoti, pasislėpti, pranešti.' }] },
      { sub: 'c.', title: 'Užduotys padaliniams', items: [{ t: 'squadTasks' }] },
      {
        sub: 'd.',
        title: 'Koordinuojančios instrukcijos',
        items: [
          { t: 'times' },
          { t: 'points' },
          { k: 'coord.ccir.pir', l: 'PIR', t: 'ml', help: 'Svarbiausi klausimai apie priešą.', ex: 'Ar priešas gavo pastiprinimą?' },
          { k: 'coord.ccir.ffir', l: 'FFIR', t: 'ml', help: 'Ką būtina žinoti apie savus.', ex: 'Skyriaus dydžio nuostoliai.' },
          { k: 'coord.ccir.eefi', l: 'EEFI', t: 'ml', help: 'Ką saugome nuo priešo.', ex: 'BVG vieta, H valanda.' },
          { k: 'coord.security', l: 'Saugumas', t: 'ml', help: 'Ginklų kontrolės statusas, parengtis, kontržvalgyba.', ex: 'Ugnis tik savigynai iki H.' },
          { t: 'actionsOn' },
          { k: 'coord.restrictions', l: 'Apribojimai', t: 'ml', ex: 'Nešaudyti į kaimo pusę.' },
          { k: 'coord.abort', l: 'Užduoties nutraukimo kriterijai', t: 'ml', ex: 'Nuostoliai > 30 %; priešas > būrio.' }
        ]
      }
    ]
  },
  {
    id: 'aprupinimas',
    num: '4.',
    title: 'APRŪPINIMAS',
    note: 'Gali pristatyti BVP.',
    items: [
      { k: 'sustainment.concept', l: 'Sumanymas', t: 'ml', help: 'Susietas su fazėmis; stūmimas ar traukimas.', ex: 'I f. pasipildome SR, II – nėra, III – stūmimu į pozicijas.' },
      { k: 'sustainment.water', l: '1 kl. – vanduo', t: 'line', ex: 'Po 2 l pas karį.' },
      { k: 'sustainment.food', l: '1 kl. – maistas', t: 'line', ex: '1 SD, karštas maistas SR.' },
      { k: 'sustainment.cl2', l: '2 kl. – OSĮL (apranga, ekipuotė)', t: 'line' },
      { k: 'sustainment.cl3', l: '3 kl. – kuras', t: 'line' },
      { k: 'sustainment.cl4', l: '4 kl. – ne OSĮL (maišai, viela)', t: 'line' },
      { k: 'sustainment.ammo', l: '5 kl. – šaudmenys', t: 'ml', ex: '2/3 skyriuose (6 dėtuvės šauliui, 4 juostos KS), 1/3 pas BVP.' },
      { k: 'sustainment.med', l: 'MED parama, SSV', t: 'ml', ex: 'Paramedikas, gelbėtojai; SSV už BVG.' },
      { k: 'sustainment.cas', l: 'WIA / KIA / MIA', t: 'ml', ex: 'PMP vietoje → SSV → evakuacija; ŽSV; dingę – BV.' },
      { k: 'sustainment.pow', l: 'Belaisviai (BSP)', t: 'ml' },
      { k: 'sustainment.civEvac', l: 'Civilių evakuacija', t: 'line' },
      { k: 'sustainment.repair', l: 'Remontas ir evakuacija', t: 'line' }
    ]
  },
  {
    id: 'vadovavimas',
    num: '5.',
    title: 'VADOVAVIMAS IR RYŠIAI',
    note: 'Gali pristatyti ryšininkas. Dažniai, šaukiniai, PACE ir slaptažodžiai imami iš „Ryšių“.',
    items: [{ k: 'chain', l: 'Vadovavimo grandinė', t: 'line', ex: 'BV → BVP → 1 SKV → 2 SKV → 3 SKV' }, { t: 'comms' }]
  },
  {
    id: 'apibendrinimas',
    title: 'Vykdymo apibendrinimas !!!',
    items: [{ k: 'summary', l: 'Apibendrinimas', t: 'ml', rows: 5, help: '3–5 sakiniai per visas fazes ir GR. Paskutinis, ką kariai išgirs.', ex: 'I fazėje voroje judame į LD… GR – OBJ mūsų, priešas sunaikintas.' }]
  },
  {
    id: 'patvirtinimas',
    title: 'Patvirtinimas',
    items: [
      { k: 'approval.author', l: 'Sudarė', t: 'line', ex: 'Būrio vadas krn. …' },
      { k: 'approval.annexes', l: 'Priedai', t: 'line', ex: 'A – manevro schema' },
      { k: 'approval.distribution', l: 'Paskirstymas', t: 'line' }
    ]
  }
];

export function getPath(o, path) {
  return path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
}

export function setPath(o, path, v) {
  const ks = path.split('.');
  let cur = o;
  ks.slice(0, -1).forEach((k) => {
    if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  });
  cur[ks[ks.length - 1]] = v;
  return o;
}

export const fieldsOf = (items) => items.flatMap((it) => (it.sub ? fieldsOf(it.items) : it.k ? [it] : []));

// Užpildymo laipsnis sekcijai (rodomas redaktoriuje)
export function sectionFill(mission, sec) {
  const fs = fieldsOf(sec.items);
  if (!fs.length) return null;
  const filled = fs.filter((f) => {
    const v = getPath(mission, f.k);
    return f.t === 'fc' ? v && (v.f || v.c) : v && String(v).trim();
  }).length;
  return [filled, fs.length];
}

// Uždavinio sakinys iš 5 dalių
export function taskSentence(t5 = {}) {
  const parts = [t5.who, t5.when, t5.what, t5.where].filter(Boolean).join(' ');
  return parts ? `${parts}${t5.why ? `, ${t5.why.startsWith('tam') ? '' : 'tam, kad '}${t5.why}` : ''}.` : '';
}

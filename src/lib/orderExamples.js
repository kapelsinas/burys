// Pavyzdiniai įsakymai mokymuisi. Scenarijai sugalvoti; struktūra – pagal LKA formą.
import { phasesFromDrill, defaultGroups } from './eigos.js';

const fc = (f, c) => ({ f, c });

const COMMON_INTRO = {
  security: 'Saugą įsakymo metu vykdo 3 sk. grandis. Užpuolus – visi į pozicijas, BVP sunaikina maketą ir žemėlapius.',
  seating: 'Pirmoje eilėje – skyrių vadai (1 sk. kairėje, 3 sk. dešinėje), už jų – grandžių vadai, gale – kiti kariai. BVP, PAR ir RYŠ – šalia BV.',
  model: 'Maketą pristato 2 sk. GV: mėlyna – savi, raudona – priešas, siūlai – ribos ir fazinės linijos, akmenukai – KT.'
};

const COMMON_WEATHER = {
  period: fc('Nuo įsakymo iki užduoties ribos', ''),
  sun: fc('Teka 0505, leidžiasi 2140', 'Šviesos daug; naktis trumpa – judėjimą planuoti 2300–0400.'),
  temp: fc('+22 / +11 °C', 'Dieną daug vandens (2 l pas karį), naktį – šiltas sluoksnis.'),
  wind: fc('3 m/s iš V', 'Garsas sklinda į R – tyla judant.'),
  visibility: fc('10 km, naktį rūkas žemumose', 'Priešas mus mato iš toli – judėti priedangoje; rūkas padeda naktį.'),
  precip: fc('Nėra', 'Keliai pravažiuojami.')
};

const EXAMPLES = {
  puolimas: {
    title: 'ALGIRDAS',
    orderNo: '001',
    refs: 'Žemėlapis 1:25 000 GSŽP, C priedas. Nuoroda: I MPK KI puolimui Nr. 1 „ARŠUS VILKAS“.',
    intro: {
      motivation: 'Šiandien mūsų būrys – kuopos smaigalys: nuo mūsų priklauso, ar kuopa galės tęsti puolimą.',
      orient:
        'Šiaurė – ten. Mastelis: žingsnis – 100 m. Mes esame SR prie miško kelio. OR ribos: Š – upelis, P – plentas. Judėsime miško keliuku iki LD MAX, toliau – į kalvą K3: tai OBJ ALGIRDAS.',
      ...COMMON_INTRO
    },
    taskOrg: 'Priskirta: KS grandis iš 2 būrio (OPCOM) – 2 skyriui. PV – 1 sk. (šturmas), RV1 – 2 sk. (parama ugnimi iš K2), RV2 – 3 sk. (rezervas).',
    weather: { ...COMMON_WEATHER, summary: 'Orai esminės įtakos neturi; rūkas naktį padeda slaptam priartėjimui.' },
    terrain: {
      size: 'OR 2 × 3 km, IR 4 × 5 km',
      obstacles: fc('Pelkė į V nuo OBJ; tankus jaunuolynas į R', 'Priešas atsitrauks tik į Š. Mes pelkę apeiname iš Š.'),
      avenues: fc('PK1 – miško keliukas iki LD, būrys voroje ~3 km/h', 'Juo judame į LD MAX.'),
      key: fc('K2 – kalvelė 200 m į PV nuo OBJ; K3 – OBJ ALGIRDAS', 'K2 – paramos ugnimi pozicija 2 sk.'),
      observation: fc('Nuo K2 atviras laukas iki OBJ, 300 m', 'KS iš K2 dengia visą šturmą.'),
      cover: fc('Griovys palei kelią iki 100 m nuo OBJ', 'Šturmo grupė artėja grioviu.'),
      summary: 'Vietovė palanki: K2 duoda paramos poziciją, griovys – priedangą šturmui.'
    },
    civ: { A: fc('Bažnyčia 1 km į R', 'Nešaudyti į tą pusę.'), P: fc('Kaime ~50 gyventojų', 'Civilius nukreipti į R, apie mus nepasakoti (EEFI).') },
    situation: {
      enemy: 'Oranžiniai prasiskverbė į LR, po kovų sustabdyti ir pereina prie gynybos.',
      enemyDisp: 'Sustiprintas skyrius K3 (OBJ ALGIRDAS), patruliai į V nuo jo.',
      enemyHigher2: 'Priešo bataliono taktinė grupė ginasi linija ežeras–kaimas X, laukia pastiprinimo.',
      enemyHigher1: 'Priešo kuopa laiko tris kalvas (K1–K3), rezervas – kaime X.',
      enemyStrength: '~10 karių, 1 PKM, 1 RPG; BMP 500 m už OBJ. ME – PKM OBJ, SE – patruliai.',
      enemyCap: 'Ginsis iki 2 val.; per 30 min. gali atvykti BMP iš kaimo X.',
      enemyCOA: 'I – patruliai stebi prieigas; II – skyrius ugnimi stabdo mus prie OBJ; III – kontratakuoja BMP arba atsitraukia į Š.',
      hvt: '1. PKM. 2. Priešo skyriaus vadas. 3. BMP.',
      bn: 'Batalionas nuo H iki H+2 vykdo ataką ir užima greitą gynybą ties LOA FELIX, tam kad sutrikdytų priešo puolamuosius veiksmus.',
      higherTask: '1 kp H val. puola ir sunaikina priešą K1–K3, tam kad bn galėtų tęsti puolimą į P.',
      higherIntent: 'Tikslas – neutralizuoti priešo žvalgų būrį. GR: OWN – kuopa K1–K3, nuostoliai ≤ 30 %; ENY – neutralizuotas; civiliai – nenukentėjo.',
      friendly: 'PV – 1 būrys (ašis MIDDLE, OBJ ALGIRDAS). RV – 2 būrys (OBJ B), RV – 3 būrys (OBJ C).',
      coManeuver: 'I – žygis ir ATT PSN; II – ataka nuo LD MAX; III – greita gynyba.',
      coSupport: 'Minosvaidžių būrys H–5 min. apšaudo OBJ (AA0001), prioritetas 1 būriui.',
      neighbours: 'Š – 2 būrys (OBJ B), P – 3 būrys (OBJ C), V – 2 ir 3 kuopos, R – nėra.'
    },
    task5: { who: '1 būrys (PV)', when: 'H val.', what: 'puola ir sunaikina priešą', where: 'objekte ALGIRDAS (K3)', why: 'kuopa galėtų tęsti puolimą P kryptimi' },
    intent: {
      purpose: 'Sunaikinti priešą OBJ ALGIRDAS ir sudaryti sąlygas kuopai tęsti puolimą.',
      keyTasks: ['Slapta priartėti prie LD.', 'Užimti OBJ ALGIRDAS.', 'Įsitvirtinti ir atremti kontrataką.'],
      endState: { own: 'Būrys OBJ, kovingas, pasirengęs tęsti.', eny: 'Priešas OBJ sunaikintas.', terrain: 'OBJ ALGIRDAS kontroliuojamas.', civ: 'Nenukentėjo.' }
    },
    phaseExtra: {
      a3: { fires: 'NU taikiniai AA0001 (OBJ) ir AA0002 (prieiga iš R) suplanuoti.', myLocation: 'Voros priekyje.' },
      a5: { enemy: 'PKM atidengia ugnį iš OBJ.', fires: 'Minosvaidžiai H–5 min. į AA0001.', myLocation: 'Prie 2 sk. K2.' },
      a6: { enemy: 'Ginasi, BMP kontratakuoja po 20–30 min.', fires: 'Ugnies perkėlimo signalas – žalia raketa.', engineer: 'Perėja per vielą šturmo kryptimi.', myLocation: 'Už 1 sk.' },
      a7: { fires: 'AA0003 – kontratakos kelias iš Š.', myLocation: 'OBJ centre.' }
    },
    exec: { cbrn: 'Dujokaukės prie savęs.', air: 'Pastebėjus droną – sustoti, pasislėpti, SALUTE.' },
    times: [['WARNO', -180], ['Įsakymo skelbimas', -120], ['Treniruotės', -90], ['PCC / PCI', -45], ['Išvykimas', 0], ['ATT PSN', 60, true], ['H valanda', 90], ['OBJ užimtas', 150, true], ['Saulėlydis', 300]],
    coord: {
      ccir: { pir: 'Ar OBJ yra kulkosvaidis? Ar priešas gavo pastiprinimą?', ffir: 'Grandies dydžio nuostoliai; šaudmenys GELTONA.', eefi: 'H valanda, ašis MIDDLE, BVG vieta.' },
      security: 'Ugnis I fazėje tik savigynai, nuo H – identifikavus priešą.',
      restrictions: 'Nešaudyti į R (bažnyčia, kaimas).',
      abort: 'Nuostoliai > 30 %; priešas OBJ didesnis nei būrys.'
    },
    sustainment: {
      concept: 'I fazėje pasipildome SR; II – papildymas neplanuojamas; III – stūmimu į pozicijas.',
      water: 'Po 2 l pas karį.',
      food: '1 SD.',
      ammo: '2/3 skyriuose (6 dėtuvės šauliui, 4 juostos KS), 1/3 pas BVP; dūmai po 2 skyriui.',
      med: 'Paramedikas su BVP; SSV už LD, atsarginė SSV SR.',
      cas: 'PMP vietoje → SSV → MEDEVAC per BV. Žuvę – ŽSV prie SSV. Dingę – nedelsiant BV.',
      pow: 'Saugo 3 sk.; BSP prie SSV.'
    },
    chain: 'BV → BVP → 1 SKV → 2 SKV → 3 SKV',
    summary: 'I fazėje voroje judame į LD, 1 sk. priekyje. II fazėje 2 sk. iš K2 prislopina OBJ, 1 sk. šturmuoja grioviu, 3 sk. rezerve. III fazėje įsitvirtiname ir atremiame kontrataką. GR – OBJ ALGIRDAS mūsų, priešas sunaikintas.'
  },

  gynyba: {
    title: 'ĄŽUOLAS',
    orderNo: '002',
    refs: 'Žemėlapis 1:25 000 GSŽP, C priedas. Nuoroda: I MPK KI gynybai Nr. 2.',
    intro: {
      motivation: 'Retransliatorius ant kalvos – kuopos ryšys su batalionu. Kol mes jį laikome, kuopa valdoma.',
      orient: 'Šiaurė – ten. Mes – SR miške į R. OR – kalva su retransliatoriumi (OBJ A) ir laukas į V iki kelio. Priešas ateis iš V per lauką arba keliu iš PV.',
      ...COMMON_INTRO
    },
    taskOrg: 'Būrys be priskyrimų. 1 ir 2 sk. – gynybos sektoriai (PV – 1 sk., ginantis kelio kryptį), 3 sk. – rezervas prie BVG.',
    weather: { ...COMMON_WEATHER, summary: 'Orai palankūs gynybai: naktį rūkas žemumose – stiprinti SP.' },
    terrain: {
      size: 'OR 1,5 × 2 km',
      obstacles: fc('Griovys su vandeniu 300 m į V', 'Priešo technika ten nepravažiuos – laukiame jo kelyje.'),
      avenues: fc('PK1 – kelias iš PV (technika); PK2 – laukas iš V (pėstieji)', '1 sk. dengia kelią, 2 sk. – lauką.'),
      key: fc('K1 – kalva su retransliatoriumi (OBJ A)', 'Laikyti bet kokia kaina.'),
      observation: fc('Nuo kalvos – 800 m atviro lauko į V', 'Priešą pamatome iš toli; SP – miško pakraštyje.'),
      cover: fc('Miško pakraštys kalvos papėdėje', 'Pozicijos pakraštyje, atsarginės – gilumoje.'),
      summary: 'Vietovė palanki gynybai: atviras laukas priešais, miškas už nugaros.'
    },
    civ: { S: fc('Retransliatoriaus bokštas', 'Nenaudoti kaip orientyro, nekelti ant jo antenų.') },
    situation: {
      enemy: 'Priešas puola V kryptimi, jo žvalgyba ieško kuopos ryšio mazgų.',
      enemyDisp: 'Žvalgybos būrys ~5 km į V; patruliai iki skyriaus.',
      enemyStrength: 'Iki būrio, 2 PKM, RPG, dronai.',
      enemyCap: 'Naktį gali infiltruotis mažomis grupėmis; NU per 15 min.',
      enemyCOA: 'I – dronais ir patruliais žvalgo; II – sutemus puola keliu su KS parama; III – nepasisekus atsitraukia ir kviečia NU.',
      hvt: '1. Priešo KS. 2. Dronų operatorius. 3. Vadas.',
      higherTask: '1 kp nuo NVK ginasi linijoje kalva–kaimas, tam kad bn išlaikytų ryšį ir pozicijas.',
      friendly: '1 būrys – OBJ A (retransliatorius). 2 būrys – kaimas į Š. 3 būrys – kuopos rezervas.',
      neighbours: 'Š – 2 būrys, P – 3 kuopa, V – priešas, R – kuopos BVG.'
    },
    task5: { who: '1 būrys', when: 'NVK 06 0600C', what: 'gina', where: 'retransliatorių OBJ A (K1)', why: 'kuopa išlaikytų ryšį su batalionu' },
    intent: {
      purpose: 'Išlaikyti OBJ A ir užtikrinti kuopos ryšį.',
      keyTasks: ['Laiku užimti ir įrengti pozicijas.', 'Laiku aptikti priešą (SP).', 'Sunaikinti priešą naikinimo zonose prieš OBJ.'],
      endState: { own: 'Būrys pozicijose, kovingas.', eny: 'Puolantis priešas sunaikintas arba atsitraukęs.', terrain: 'OBJ A mūsų.', civ: 'Nenukentėjo.' }
    },
    phaseExtra: {
      g3: { engineer: 'Savo pajėgomis: pozicijos su parapetu, vielos ties keliu.', myLocation: 'Tarp skyrių pozicijų.' },
      g5: { fires: 'NU taikiniai AA0101 (kelias) ir AA0102 (laukas).', myLocation: 'BVG.' },
      g6: { fires: 'FPL – KS; NU AA0101 BV komanda.', myLocation: 'Už puolamo skyriaus.' }
    },
    exec: { cbrn: 'Dujokaukės prie savęs.', air: 'Dronai – maskuotė, nešaudyti į juos be komandos, SALUTE.' },
    times: [['Įsakymo skelbimas', -120], ['Išvykimas', 0], ['Pozicijos užimtos', 120, true], ['Ryšio patikra', 180], ['Stand-to (sutemos)', 600], ['Naktinis režimas', 660]],
    coord: {
      ccir: { pir: 'Iš kur ir kokio dydžio priešas artėja? Ar naudoja dronus?', ffir: 'SP prarastas; šaudmenys GELTONA; ryšio nėra > 30 min.', eefi: 'Pozicijų ir BVG vietos, slaptažodžiai.' },
      security: 'Ugnis – BV komanda arba priešui pasiekus 300 m liniją. 1/3 stebi, 2/3 ilsisi.',
      restrictions: 'Neiti į retransliatoriaus aptvarą.',
      abort: 'Tik KV įsakymu.'
    },
    sustainment: {
      concept: 'Visos atsargos – su savimi; papildymas kas 24 val. stūmimu į BVG.',
      water: 'Po 2 l pas karį, rezervas 20 l BVG.',
      food: '2 SD.',
      cl4: 'Maišai po 20 skyriui, viela – BVP.',
      ammo: '2/3 skyriuose, 1/3 BVG.',
      med: 'SSV už BVG, atsarginė – SR.',
      cas: 'PMP pozicijoje → SSV → MEDEVAC per BV.'
    },
    chain: 'BV → BVP → 1 SKV → 2 SKV → 3 SKV',
    summary: 'Užimame OBJ A, išstatome SP ir įsirengiame pagal darbų eiliškumą. 1 sk. dengia kelią, 2 sk. – lauką, 3 sk. – rezervas prie BVG. Priešą sunaikiname prieš OBJ ugnimi ir NU. GR – OBJ A mūsų, ryšys veikia.'
  },

  pasala: {
    title: 'VILKAS',
    orderNo: '003',
    refs: 'Žemėlapis 1:25 000 GSŽP, C priedas. Nuoroda: I MPK KI Nr. 3.',
    intro: {
      motivation: 'Priešo žvalgai kasnakt naudoja tą patį kelią. Šiąnakt jį uždarome.',
      orient: 'Šiaurė – ten. Mes – SR. Miško keliu į Š iki ORP, toliau 300 m iki kelio vingio – tai naikinimo zona.',
      ...COMMON_INTRO
    },
    taskOrg: 'Būrys be priskyrimų. Naikinimo grupė – 1 sk. (PV), paramos – 2 sk. (su KS), apsaugos – 3 sk. (Š ir P postai).',
    weather: { ...COMMON_WEATHER, summary: 'Trumpa naktis: pozicijas užimti iki 2300, atsitraukti iki 0400.' },
    terrain: {
      size: 'OR 1 × 2 km',
      obstacles: fc('Status šlaitas į V nuo kelio', 'Priešas į tą pusę nepabėgs – naikinimo zona prie šlaito.'),
      avenues: fc('Miško kelias Š–P, vienas važiuojamas', 'Priešas ateis keliu; apsauga abiejuose galuose.'),
      key: fc('Kelio vingis su kalvele R pusėje', 'Paramos grupė ant kalvelės, matomumas į visą vingį.'),
      observation: fc('Naktį 50–100 m su NVG', 'Iniciavimas iš arti, ribos pažymėtos.'),
      cover: fc('Tankus jaunuolynas palei kelią', 'Gera maskuotė, bet sunkus judėjimas – keliai į pozicijas iš anksto.')
    },
    situation: {
      enemy: 'Priešo žvalgai patruliuoja už savo gynybos linijos.',
      enemyDisp: 'Patrulis iki skyriaus kasnakt apie 0100 eina miško keliu iš Š į P.',
      enemyStrength: '6–8 kariai, 1 PKM, NVG.',
      enemyCap: 'Kontakto atveju per 15 min. gali sulaukti NU ir greitojo reagavimo skyriaus.',
      enemyCOA: 'Patrulis eina keliu voroje, priekyje 2 žvalgai, sustoja vingyje pasiklausyti.',
      hvt: '1. Patrulio vadas. 2. Radijo stotis. 3. PKM.',
      higherTask: '1 kp vykdo pasalas priešo žvalgų keliuose, tam kad priešas liktų be informacijos.',
      neighbours: 'Š – priešas, P – 2 būrys (pasala kitame kelyje), V, R – nėra.'
    },
    task5: { who: '1 būrys', when: 'nuo 06 2300C iki 07 0400C', what: 'vykdo pasalą ir sunaikina priešo patrulį', where: 'miško kelio vingyje (naikinimo zona VILKAS)', why: 'priešas negautų žvalgybos informacijos apie kuopą' },
    intent: {
      purpose: 'Sunaikinti priešo patrulį ir paimti dokumentus bei ryšio priemones.',
      keyTasks: ['Slapta užimti pasalos vietą.', 'Sunaikinti patrulį naikinimo zonoje.', 'Saugiai atsitraukti į ORP.'],
      endState: { own: 'Būrys ORP, visi suskaičiuoti.', eny: 'Patrulis sunaikintas, dokumentai paimti.', terrain: 'Nereikšminga.', civ: 'Nedalyvauja.' }
    },
    phaseExtra: {
      p4: { myLocation: 'Iniciavimo vietoje prie naikinimo grupės.' },
      p6: { fires: 'NU AA0201 – priešo atsitraukimo kelias į Š (BV komanda).', myLocation: 'Iniciavimo vietoje.' },
      p8: { fires: 'NU AA0201, jei persekioja.', myLocation: 'Su paramos grupe.' }
    },
    exec: { cbrn: 'Nėra.', air: 'Dronai naktį su termovizoriais – nejudėti, dengtis.' },
    times: [['Įsakymo skelbimas', -240], ['Treniruotės', -180], ['PCC / PCI', -60], ['Išvykimas', 0], ['ORP', 60, true], ['Pozicijos užimtos', 120, true], ['Tikėtinas priešas', 240], ['Užduoties riba', 360]],
    coord: {
      ccir: { pir: 'Ar patrulis didesnis nei skyrius? Ar jį lydi technika?', ffir: 'Pasala aptikta; sužeistasis.', eefi: 'ORP vieta, iniciavimo laikas.' },
      security: 'Ginklai – saugikliai iki iniciavimo. Tik BV iniciuoja.',
      restrictions: 'Nešaudyti už naikinimo zonos ribų (P – 2 būrys).',
      abort: 'Priešas didesnis nei skyrius arba su technika – praleisti, SALUTE KV.'
    },
    sustainment: {
      concept: 'Visi su savimi, kuprinės ORP.',
      water: 'Po 1,5 l pas karį.',
      ammo: 'Pilni komplektai, KS – 6 juostos; dūmai – 2 naikinimo grupei.',
      med: 'PAR ORP; SSV – ORP.',
      cas: 'Kratymo metu – SG; atsitraukiant nešami į ORP.',
      pow: 'Kratyti, tyla, atskirti, saugoti, skubiai išvesti – BVP.'
    },
    chain: 'BV → BVP → 1 SKV → 2 SKV → 3 SKV',
    summary: 'Slapta pasiekiame ORP, BV su SKV išžvalgo vietą. Užimame: apsauga, parama, naikinimas. BV iniciuoja, ugnis į zoną, signalu – kratymas. Atsitraukiame atvirkštine tvarka į ORP, skaičiuotė ir grįžimas kitu keliu. GR – patrulis sunaikintas, visi grįžę.'
  }
};


// Papildymas, kad pavyzdžiuose būtų užpildyti VISI įsakymo laukai (antraštė, analizės, aprūpinimas,
// patvirtinimas) ir konkrečios užduotys kiekvienam skyriui kiekvienoje fazėje.
const COMMON_FULL = {
  copyNo: '1 iš 3',
  weatherExtra: {
    clouds: fc('Debesuota, mėnulis – priešpilnis, teka 2210', 'Naktį šviesu – judėti šešėlyje, ne prieš mėnulį.'),
    humidity: fc('75 %, ryte rasa', 'Rūkas žemumose iki 0800 – stebėjimas ribotas.')
  },
  civFull: {
    A: fc('Bažnyčia ir kapinės 1 km į R', 'Nešaudyti į tą pusę, nenaudoti kaip orientyro ugniai.'),
    S: fc('Tiltas per upelį, elektros linija', 'Nesunaikinti – reikės kuopai; po elektros linija nekelti antenų.'),
    C: fc('Kaime veikia ambulatorija', 'Civiliai sužeistieji – ten per KV.'),
    O: fc('Raudonasis Kryžius, seniūnija', 'Nekliudyti, apie juos pranešti KV.'),
    P: fc('Kaime ~50 gyventojų, dalis palanki priešui', 'Apie mus nepasakoti (EEFI), civilius nukreipti į R.'),
    E: fc('Sekmadienį – turgus kaime', 'Daugiau žmonių ir transporto keliuose.')
  },
  sustainmentFull: {
    cl2: 'Kiekvienas – pilna ekipuotė, lietpalčiai, atsarginės kojinės; baterijos NVG 2 kompl.',
    cl3: 'Nėra (būrys pėsčiomis). Transportas – kuopos.',
    cl4: 'Maišai smėliui – po 20 skyriui, kastuvai – kiekvienam.',
    civEvac: 'Civilius nukreipti į R kaimo pusę, apie juos pranešti KV.',
    repair: 'Sugedusi ginkluotė – pas BVP, keičiama iš kuopos rezervo.'
  },
  approval: { author: 'Būrio vadas kar. K. Vadas', annexes: 'A – manevro schema; B – sektorių schemos; C – ryšių lentelė', distribution: 'SKV, BVP, PAR, RYŠ; 1 egz. – KV' }
};

const FULL = {
  puolimas: {
    regNo: 'KI-1B-001',
    hqNote: 'BVG – su 2 sk. K2 (II fazėje), OBJ centre (III fazėje).',
    situationExtra: {},
    recon: { a2: 'BV su SKV – maršrutas, LD, K2.', a4: '1 sk. priekyje – smaigalys.', a5: '2 sk. stebi OBJ nuo K2.', a7: 'Po 2 karius į Š ir R – SP.' },
    tasks: {
      a1: { s1: 'Treniruoja šturmą grioviu ir valymą poromis. Perėjos komanda – GV A.', s2: 'Treniruoja K2 užėmimą ir ugnies perkėlimą žalia raketa.', s3: 'Treniruoja belaisvių tvarką ir sužeistųjų nešimą iš OBJ.' },
      a3: { s1: 'Voros priekyje, smaigalys – A grandis.', s2: 'Antras, su KS grandimi.', s3: 'Voros gale, užnugario apsauga.' },
      a4: { s1: 'Nuo LD – griovio link, iki šturmo pozicijos (100 m nuo OBJ).', s2: 'Nuo LD – į K2 pietine puse, slaptai.', s3: 'Paskui 1 sk. 150 m atstumu.' },
      a5: { s1: 'Šturmo pozicijoje griovyje, laukia signalo.', s2: 'K2: KS – ribos medžių eilė ir kelias, prislopina OBJ BV signalu.', s3: 'Už griovio vingio, pasiruošęs.' },
      a6: { s1: 'Šturmuoja OBJ grioviu, valo poromis iš P į Š.', s2: 'Ugnis į OBJ, žalia raketa – perkelia į Š nuo OBJ.', s3: 'Pasiruošęs perimti šturmą arba užimti Š flangą.' },
      a7: { s1: 'OBJ Š dalis (12–3 val.), kratymas.', s2: 'Persikelia į OBJ, R dalis (3–6 val.), KS – į Š.', s3: 'OBJ P ir V dalis (6–12 val.), belaisviai.' }
    }
  },
  gynyba: {
    regNo: 'KI-1B-002',
    recon: { g2: 'BV su SKV – sektoriai ir SP vietos.', g4: 'SP1 (1 sk.) ties keliu, SP2 (2 sk.) lauko pakraštyje.', g5: 'SP stebi, praneša SALUTE.' },
    tasks: {
      g1: { s1: 'Treniruoja sektoriaus užėmimą ir SP1 iškėlimą.', s2: 'Treniruoja sektoriaus užėmimą ir SP2 iškėlimą.', s3: 'Treniruoja kontratakos maršrutą į abu sektorius.' },
      g2: { s1: 'Kairysis sektorius – kelias iš PV. SP1 300 m į V prie kelio.', s2: 'Dešinysis sektorius – laukas iš V. SP2 200 m lauko pakraštyje.', s3: 'Rezervas prie BVG, saugo BVG ir SSV.' },
      g3: { s1: 'KS – kelio kryptimi (FPL palei kelią), vielos ties keliu.', s2: 'KS – lauko kryptimi, ribos su 1 sk. – vieniša pušis.', s3: 'Rezervo pozicijos, kontratakos maršrutai pažymėti.' },
      g6: { s1: 'Naikina priešą kelyje, remia 2 sk. per ribą.', s2: 'Naikina priešą lauke, remia 1 sk.', s3: 'BV komanda – sustiprina puolamą sektorių.' },
      g8: { s1: 'LACE BV, pozicijų atkūrimas.', s2: 'LACE BV, pozicijų atkūrimas.', s3: 'Grįžta į rezervą, perneša šaudmenis.' }
    }
  },
  pasala: {
    regNo: 'KI-1B-003',
    recon: { p3: 'BV su SKV ir 2 kariais iš 3 sk. – naikinimo zona.', p5: 'Apsaugos postai Š ir P kelyje.' },
    tasks: {
      p2: { s1: 'Voros viduryje.', s2: 'Antras, KS paruoštas.', s3: 'Voros priekyje ir gale – apsauga.' },
      p4: { s1: 'Paskutiniai: linija palei šlaitą, ribos – du kelmai.', s2: 'Kalvelėje R pusėje, KS sektorius – visas vingis.', s3: 'Pirmi: A grandis – Š postas, B grandis – P postas.' },
      p6: { s1: 'Ugnis į savo sektorių zonoje.', s2: 'Ugnis per zoną, signalu – perkelia į Š.', s3: 'Neleidžia priešui ateiti iš Š ir P.' },
      p7: { s1: 'Kratymas poromis: dokumentai, ryšio priemonės.', s2: 'Dengia, ugnis už zonos.', s3: 'Stebi prieigas.' },
      p8: { s1: 'Atsitraukia pirmi su paimtais daiktais.', s2: 'Antri.', s3: 'Paskutiniai, gavę signalą.' }
    }
  }
};

export const EXAMPLE_TYPES = Object.keys(EXAMPLES);

const pad = (n) => String(n).padStart(2, '0');
const localIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

// Grąžina pilną misijos objektą su pavyzdžio turiniu (laikai – nuo dabar)
export function exampleMission(type, base, squadIds) {
  const ex = EXAMPLES[type];
  if (!ex) return base;
  const groups = defaultGroups(type, squadIds);
  const phases = phasesFromDrill(type, groups).map((p) => ({ ...p, ...(ex.phaseExtra?.[p.step] || {}) }));
  const t0 = new Date();
  t0.setMinutes(0, 0, 0);
  t0.setHours(t0.getHours() + 4);
  const { phaseExtra, times, task5, ...rest } = ex;
  const m = structuredClone({ ...base, ...rest });
  m.type = type;
  m.groups = groups;
  m.phases = phases;
  m.now = null;
  m.task5 = task5;
  m.task = '';
  m.dtg = `${String(t0.getDate()).padStart(2, '0')} ${String((t0.getHours() + 20) % 24).padStart(2, '0')}00${['B', 'C'][+(t0.getTimezoneOffset() === -180)]} ${['SAU', 'VAS', 'KOV', 'BAL', 'GEG', 'BIR', 'LIE', 'RGP', 'RGS', 'SPA', 'LAP', 'GRD'][t0.getMonth()]}${String(t0.getFullYear()).slice(2)}`;
  m.hq = '35U LA 8040 3010';
  m.times = times.map(([label, min, nvk], i) => ({ id: 'ex' + i, label, time: localIso(new Date(t0.getTime() + min * 60000)), nvk: !!nvk }));
  m.intent = { ...base.intent, ...ex.intent };
  m.coord = { ...base.coord, ...ex.coord, actionsOn: base.coord.actionsOn };
  m.sustainment = { ...base.sustainment, ...COMMON_FULL.sustainmentFull, ...ex.sustainment };
  // pilnas užpildymas
  const F = FULL[type] || {};
  m.copyNo = COMMON_FULL.copyNo;
  m.regNo = F.regNo || '';
  m.dtg = m.dtg || '';
  m.weather = { ...m.weather, ...COMMON_FULL.weatherExtra, ...ex.weather };
  m.civ = { ...COMMON_FULL.civFull, ...(ex.civ || {}) };
  m.approval = COMMON_FULL.approval;
  m.coord.points = 'Ribos – žr. žemėlapį. Fazinės linijos ir LD – pagal schemą A priede.';
  m.phases = m.phases.map((p) => {
    const sq = F.tasks?.[p.step] || {};
    const tasks = { ...p.tasks };
    squadIds.forEach((id, i) => {
      const t = sq['s' + (i + 1)];
      if (t) tasks[id] = t;
    });
    return { ...p, tasks, recon: F.recon?.[p.step] || p.recon || '', enemy: p.enemy || ex.phaseEnemy?.[p.step] || '' };
  });
  return m;
}

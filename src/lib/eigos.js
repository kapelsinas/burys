// Standartinės būrio operacijų eigos: gynyba, puolimas, pasala.
// Pagrindas: LKA mokymo medžiaga (puolimo operacijų plakatai: susitelkimo rajonas → judėjimas į LD →
// manevras → išsidėstymas → šturmas → įsitvirtinimas ir reorganizacija) ir ATP 3-21.8 (FM 3-21.8),
// kuriuo remiasi LK pėstininkų būrio taktika. BV kiekvienai misijai gali tekstus pataisyti.
//
// Kiekvienas žingsnis: all – ką daro visi; groups – ką daro skyrius pagal paskirtą grupę;
// roles – ką daro konkreti rolė. Karys mato: savo grupės + savo rolės + visų tekstą.

export const ROLE_KEYS = ['BV', 'BVP', 'RYS', 'PAR', 'SKV', 'GV', 'KS', 'KSP', 'GS', 'SG', 'TS', 'S'];

export const DRILLS = {
  gynyba: {
    label: 'Gynyba',
    groups: { sekt: 'Gynybos sektorius', rez: 'Rezervas' },
    defaultGroups: ['sekt', 'sekt', 'rez'],
    keyPoints: [
      'Pirma – apsauga, tik tada užėmimas ir darbai.',
      'Darbų eiliškumas: apsauga → ginklai ir sektoriai → ugnies kortelės → ryšys → kasimas → maskavimas → kliūtys → atsarginės pozicijos.',
      'Dirbama poromis: vienas stebi, kitas dirba.',
      'Ugnis atidengiama tik BV komanda arba priešui pasiekus nustatytą liniją.',
      'Pozicija nekeičiama be komandos. Po kontakto – LACE BV.'
    ],
    steps: [
      {
        id: 'g1',
        name: 'Pasiruošimas',
        start: 'Gavus WARNO / įsakymą',
        end: 'PCI baigtas, išvykimas',
        all: 'Išklausyti įsakymą. Žinoti: savo sektorių, slaptažodį, CCP, PACE, signalus. PCC: ginklas, dėtuvės, kastuvas, maišai, vanduo, PMP. Treniruotės: pozicijų užėmimas, veiksmai kontakto metu, sužeistojo nešimas į CCP.',
        groups: {
          sekt: 'Treniruoti sektoriaus užėmimą ir SP iškėlimą, ugnies perdavimą kaimynui per ribą.',
          rez: 'Treniruoti kontratakos ir sektoriaus sustiprinimo maršrutus.'
        },
        roles: {
          BV: 'PVP, WARNO, kovinis įsakymas, backbrief iš SKV, treniruočių kontrolė.',
          BVP: 'Šaudmenys, vanduo keliems paroms, įrankiai, maskavimo priemonės, PCI.',
          RYS: 'Stotys, baterijos, dažniai, laidinis ryšys su SP (jei yra), ryšio patikra su kuopa.',
          PAR: 'MED krepšys, CCP ir atsarginės CCP planas, nešimo priemonės.',
          SKV: 'Skyriaus įsakymas, grandžių ir ginklų paskirstymas, PCC, backbrief BV.',
          GV: 'Grandies ekipuotės ir šaudmenų patikra, kiekvienas žino savo vietą.',
          KS: 'Kulkosvaidis, juostos, atsarginis vamzdis, dvikojis, valymo priemonės.',
          KSP: 'Juostos, atsarginis vamzdis, padėti KS.',
          GS: 'Šūviai, užnugario pavojaus zona.',
          SG: 'Skyriaus MED krepšys, turnikėtai pasiekiami.',
          TS: 'Taikiklis pritaikytas, žiūronai.',
          S: 'Ekipuotė, dėtuvės, kastuvas, maskavimas.'
        }
      },
      {
        id: 'g2',
        name: 'Rekognoskuotė ir rajono užėmimas',
        start: 'Atvykus į gynybos rajoną',
        end: 'Skyriai sektoriuose, SP iškelti',
        all: 'Pirma – apsauga (360°). BV su SKV apžiūri vietovę, kiti laukia saugomoje vietoje. Skyriai įvedami į sektorius tyliai, maskuojantis.',
        groups: {
          sekt: 'Užimti sektorių pagal BV nurodymą, iškelti SP 100–300 m priekyje, pažymėti ribas su kaimynais.',
          rez: 'Užimti rezervo poziciją prie BVG, saugoti BVG ir CCP.'
        },
        roles: {
          BV: 'Rekognoskuotė su SKV: sektoriai ir ribos, KS vietos, BVG, CCP, kliūčių vietos, SP vietos.',
          BVP: 'BVG, CCP ir šaudmenų punkto vietos, vedlio vaidmuo skyriams.',
          RYS: 'Su BV, ryšys su kuopa: „rajone“.',
          PAR: 'Su BVP – CCP ir atsarginė CCP.',
          SKV: 'Su BV rekognoskuotėje, po to įveda skyrių, parodo kiekvienam poziciją ir sektorių.',
          GV: 'Grandies apsauga, kol SKV rekognoskuotėje.',
          KS: 'Užimti pagrindinę poziciją, kurią parodo SKV.',
          S: 'Stebėti savo sektorių, kol vyksta užėmimas.'
        }
      },
      {
        id: 'g3',
        name: 'Pozicijų įrengimas',
        start: 'Sektoriai užimti',
        end: 'Pozicijos įrengtos, sektorių schemos pas BV',
        all: 'Darbų eiliškumas: 1) apsauga ir SP; 2) KS, GS vietos, sektoriai ir ribos; 3) apšaudymo laukų išvalymas, ugnies kortelės; 4) ryšys su BVG ir kaimynais; 5) kovos pozicijų kasimas (parapetas, priedanga); 6) maskavimas; 7) kliūtys; 8) atsarginės ir papildomos pozicijos; 9) poilsio grafikas. Dirbama poromis.',
        groups: {
          sekt: 'Pozicijos pagal eiliškumą. Sektoriaus schema BV. Ribos sutampa su kaimyniniu skyriumi.',
          rez: 'Rezervo pozicijos, kontratakos ir sustiprinimo maršrutų žvalgyba ir treniruotė.'
        },
        roles: {
          BV: 'Tikrina pozicijas ir sektorius, surenka sektorių schemas, sudaro būrio schemą KV, NU taikiniai.',
          BVP: 'Darbų kontrolė, šaudmenų išdavimas, budėjimo ir poilsio grafikas.',
          RYS: 'Ryšys su kuopa ir SP, signalų lentelė, ryšio patikros grafikas.',
          PAR: 'Įrengti CCP ir atsarginę CCP, apeiti skyrius – visi žino kelią į CCP.',
          SKV: 'Skirsto darbus, tikrina sektorius ir ugnies korteles, sektoriaus schema BV.',
          GV: 'Grandies pozicijos, sektoriai kiekvienam kariui, poros darbas.',
          KS: 'Pagrindinė ir atsarginė pozicija, galutinė apsaugos ugnies linija (FPL), ugnies kortelė.',
          KSP: 'Padėti įrengti KS poziciją, juostos paruoštos.',
          GS: 'Tikėtini technikos keliai, laisva užnugario zona.',
          TS: 'Pozicija su gera apžvalga, orientyrai ir atstumai.',
          SG: 'Žinoti kelią į CCP iš savo skyriaus.',
          S: 'Kasti poziciją poroje, ugnies kortelė, maskavimas.'
        }
      },
      {
        id: 'g4',
        name: 'Gynyba ir stebėjimas',
        start: 'Pozicijos įrengtos',
        end: 'SP pastebėjo priešą',
        all: 'Parengtis pagal BV (pvz. 1/3 stebi). „Stand-to“ – visi pozicijose prieš aušrą ir sutemus. Triukšmo ir šviesos drausmė. Pozicijos tobulinamos.',
        groups: {
          sekt: 'Stebėti sektorių, SP keitimas grafiku, SP raportai (SALUTE).',
          rez: 'Poilsis ir darbai, pasirengęs veikti BV komanda.'
        },
        roles: {
          BV: 'Tikrina parengtį, SITREP KV, sprendžia dėl parengties lygio.',
          BVP: 'Apeina pozicijas: vanduo, šaudmenys, sanitarija, poilsis.',
          RYS: 'Ryšio patikros grafiku, radijo žurnalas.',
          PAR: 'Su BVP apeina pozicijas – sveikata, šaltis/karštis, nuotaika.',
          SKV: 'Budėjimo grafikas skyriuje, raportai BV.',
          S: 'Stebėti sektorių, nemiegoti poste, pastebėjus – pranešti GV.'
        }
      },
      {
        id: 'g5',
        name: 'Priešo artėjimas',
        start: 'SP pastebėjo priešą',
        end: 'Priešas pasiekė ugnies atidengimo liniją',
        all: 'Visi pozicijose, ginklai į sektorius, ugnis neatidengiama. SP atsitraukia BV komanda.',
        groups: {
          sekt: 'Priimti grįžtantį SP (slaptažodis), stebėti, laukti komandos.',
          rez: 'Pasiruošti sustiprinti grėsmingiausią sektorių.'
        },
        roles: {
          BV: 'SALUTE KV, NU į tolimus taikinius, SP atitraukimo komanda.',
          RYS: 'Kontakto raportas KV, NU iškvietimas.',
          SKV: 'Skirsto taikinius, kontroliuoja ugnies discipliną.',
          KS: 'Taikytis, laukti komandos ar FPL linijos.'
        }
      },
      {
        id: 'g6',
        name: 'Priešo atakos atrėmimas',
        start: 'BV komanda „Ugnis“',
        end: 'Ataka atremta',
        all: 'Ugnis savo sektoriuose, ugnį valdo GV ir SKV. Priešui priartėjus – FPL. Pozicija nekeičiama be komandos. Sužeistieji – PMP priedangoje.',
        groups: {
          sekt: 'Naikinti priešą savo sektoriuje, remti kaimyną ugnimi per ribą, raportai BV.',
          rez: 'BV komanda – sustiprinti puolamą sektorių arba kontratakuoti.'
        },
        roles: {
          BV: 'Valdo ugnį ir rezervą, NU, raportai KV.',
          BVP: 'Šaudmenų papildymas į pozicijas, sužeistųjų evakuacija į CCP.',
          RYS: 'Ryšys su KV, NU koregavimas.',
          PAR: 'CCP – priima ir rūšiuoja sužeistuosius, MEDEVAC per BV.',
          SKV: 'Ugnies valdymas, šaudmenų būklė, raportai BV.',
          KS: 'FPL, kai priešas pasiekia nustatytą liniją; vamzdžio keitimas.',
          KSP: 'Juostos, vamzdžio keitimas, stebėti taikinius.',
          GS: 'Technika ir kulkosvaidžių lizdai.',
          SG: 'PMP skyriuje, sužeistąjį – į CCP.',
          TS: 'Vadai, kulkosvaidininkai, stebėtojai.'
        }
      },
      {
        id: 'g7',
        name: 'Kontrataka arba atsitraukimas',
        start: 'BV komanda',
        end: 'Pozicijos atkurtos arba būrys naujose pozicijose',
        all: 'Tik pagal BV komandą: rezervas kontratakuoja numatytu maršrutu ARBA atsitraukiama į atsargines pozicijas, dengiant poromis.',
        groups: {
          sekt: 'Ugnimi remti kontrataką arba atsitraukti pagal planą, dengiant vieni kitus.',
          rez: 'Kontrataka numatytu maršrutu arba atsitraukimo dengimas.'
        },
        roles: {
          BV: 'Sprendimas, raportas KV.',
          BVP: 'Skaičiuotė, sužeistieji ir šaudmenys pirmiausia.',
          SKV: 'Skaičiuotė, skyrius juda tik komanda.'
        }
      },
      {
        id: 'g8',
        name: 'Įsitvirtinimas ir reorganizacija',
        start: 'Ataka atremta',
        end: 'LACE ir SITREP KV',
        all: 'Pozicijos atkuriamos, šaudmenys perskirstomi, sužeistieji evakuojami, iškritę vadai pakeičiami. Pasiruošti kitai atakai.',
        groups: { sekt: 'LACE BV, pozicijų atkūrimas.', rez: 'Grįžti į rezervo poziciją arba užimti BV nurodytą sektorių.' },
        roles: {
          BV: 'Surenka LACE, SITREP KV, perskirsto pajėgas.',
          BVP: 'Šaudmenų papildymas, nuostolių sąrašas.',
          RYS: 'SITREP KV.',
          PAR: 'Sužeistųjų būklė, MEDEVAC.',
          SKV: 'LACE BV per 5 min.: vanduo, šaudmenys, nuostoliai, įranga.'
        }
      }
    ]
  },

  puolimas: {
    label: 'Puolimas',
    groups: { sturm: 'Šturmo grupė', param: 'Paramos grupė', rez: 'Rezervas' },
    defaultGroups: ['sturm', 'param', 'rez'],
    keyPoints: [
      'Eiga: susitelkimo rajonas → žvalgyba → judėjimas į LD → manevras → išsidėstymas → šturmas → įsitvirtinimas ir reorganizacija.',
      'LD kertama nustatytu laiku (H valanda).',
      'Paramos grupė prislopina OBJ, šturmo grupė juda judesiu ir ugnimi.',
      'Ugnis perkeliama tik signalu – žinok signalą.',
      'Išvalius OBJ – iškart greita gynyba ir LACE.'
    ],
    steps: [
      {
        id: 'a1',
        name: 'Susitelkimo rajonas ir pasiruošimas',
        start: 'Gavus WARNO / įsakymą',
        end: 'PCI baigtas',
        all: 'Išklausyti įsakymą. Žinoti: OBJ, LD, signalus (šturmas, ugnies perkėlimas, OBJ švarus), CCP. Treniruotės: judesys ir ugnis, perėja per kliūtis, valymas poromis. PCC.',
        groups: {
          sturm: 'Treniruoti šturmą ir valymą poromis, perėją per kliūtis.',
          param: 'Treniruoti paramos pozicijos užėmimą, ugnies valdymą ir perkėlimą signalu.',
          rez: 'Treniruoti šturmo perėmimą, belaisvių tvarką, sužeistųjų nešimą.'
        },
        roles: {
          BV: 'PVP, kovinis įsakymas, backbrief, treniruotės, signalų patikra.',
          BVP: 'Šaudmenys (ypač KS), granatos, PCI, belaisvių priemonės.',
          RYS: 'Ryšio patikra, NU iškvietimo duomenys, signalų lentelė.',
          PAR: 'MED krepšys, CCP už LD planas.',
          SKV: 'Skyriaus įsakymas, PCC, backbrief BV.',
          GV: 'Grandies ekipuotė, kiekvienas žino savo vietą formuotėje.',
          KS: 'Juostos ir atsarginis vamzdis – paramai reikia daug šaudmenų.',
          GS: 'Šūviai prieš bunkerius / techniką.',
          SG: 'MED krepšys, turnikėtai.',
          S: 'Dėtuvės, granatos, ekipuotė pritvirtinta ir tyli.'
        }
      },
      {
        id: 'a2',
        name: 'Žvalgyba',
        start: 'Jei leidžia laikas',
        end: 'BV ir SKV grįžo',
        all: 'Kiti lieka susitelkimo rajone: apsauga, pasiruošimas, poilsis.',
        groups: {},
        roles: {
          BV: 'Su SKV patikrina maršrutą, ATT PSN, LD, paramos ir šturmo pozicijas, kliūtis. Išeidamas palieka nurodymus (kur, su kuo, kiek laiko, ką daryti negrįžus, veiksmai kontakto metu).',
          BVP: 'Vadovauja susitelkimo rajone.',
          SKV: 'Su BV žvalgyboje, grįžęs patikslina skyriui.'
        }
      },
      {
        id: 'a3',
        name: 'Judėjimas į LD',
        start: 'Išvykimas',
        end: 'LD kertama H valandą',
        all: 'Paslėptas žygis per ATT PSN. ATT PSN – paskutinis pasiruošimas: užtaisyta, šalmai, signalai patikslinti. LD kertama nustatytu laiku.',
        groups: {
          sturm: 'Žygio tvarka pagal BV.',
          param: 'Žygio tvarka pagal BV.',
          rez: 'Žygio gale.'
        },
        roles: {
          BV: 'Laikas ir kryptis, raportas KV „ATT PSN“, „kertu LD“.',
          BVP: 'Voros gale, skaičiuotė.',
          RYS: 'Šalia BV, raportai KV.',
          PAR: 'Su BVP.'
        }
      },
      {
        id: 'a4',
        name: 'Manevras',
        start: 'Perėjus LD',
        end: 'Grupės prie savo pozicijų',
        all: 'Judama formuote pagal vietovę, išnaudojant priedangą. Kontaktas – ugnis į priešą, pranešti, BV sprendžia.',
        groups: {
          sturm: 'Juda į šturmo poziciją (paskutinė priedanga prieš OBJ).',
          param: 'Juda į paramos ugnimi poziciją.',
          rez: 'Seka paskui šturmo grupę BV nurodytu atstumu.'
        },
        roles: { BV: 'Su ta grupe, kurios vieta svarbiausia, valdo judėjimą.' }
      },
      {
        id: 'a5',
        name: 'Išsidėstymas',
        start: 'Grupės prie pozicijų',
        end: 'Parama pozicijoje, šturmo grupė pasiruošusi',
        all: 'Paramos grupė užima poziciją ir pradeda prislopinti OBJ BV signalu. Šturmo grupė išsidėsto šturmo pozicijoje.',
        groups: {
          sturm: 'Išsidėstyti šturmo pozicijoje, perėjos komanda – prie kliūties.',
          param: 'Užimti poziciją, sektorius ir ribos, prislopinti OBJ signalu.',
          rez: 'Pozicija už šturmo grupės, pasiruošęs.'
        },
        roles: {
          BV: 'Tikrina pasirengimą, NU, signalas šturmui.',
          RYS: 'NU iškvietimas ir perkėlimas per KV.',
          KS: 'Prislopinimas: pradžioje ilgos serijos, po to ritminga ugnis.',
          GS: 'Bunkeriai, pastatai, technika – prieš šturmą.',
          TS: 'Vadai, kulkosvaidininkai OBJ.'
        }
      },
      {
        id: 'a6',
        name: 'Šturmas',
        start: 'BV signalas šturmui',
        end: 'Signalas „OBJ švarus“',
        all: 'Šturmo grupė judesiu ir ugnimi (poromis, grandimis) pasiekia ir išvalo OBJ. Paramos ugnis perkeliama signalu, kai šturmas priartėja. Sužeistieji – priedangoje, šturmas tęsiasi.',
        groups: {
          sturm: 'Perėja per kliūtis, šturmas per OBJ, valymas poromis, priešas nukenksminamas, „švaru“ signalai.',
          param: 'Ugnis į OBJ, signalu – perkelti už OBJ arba nutraukti. Po to persikelti į OBJ BV nurodymu.',
          rez: 'Pasiruošęs perimti šturmą arba užimti flangą BV komanda.'
        },
        roles: {
          BV: 'Valdo šturmą, duoda ugnies perkėlimo signalą.',
          BVP: 'Su rezervu: šaudmenys, sužeistųjų evakuacija iš OBJ.',
          RYS: 'Raportai KV, NU perkėlimas.',
          PAR: 'CCP už LD / šalia BVP, priima sužeistuosius.',
          SKV: 'Valdo grandžių judesį ir ugnį, praneša BV.',
          GV: 'Grandies judesys ir ugnis („juda – dengia“).',
          SG: 'PMP priedangoje, sužeistąjį – į CCP po šturmo.'
        }
      },
      {
        id: 'a7',
        name: 'Įsitvirtinimas ir reorganizacija',
        start: 'OBJ išvalytas',
        end: 'Gynyba įrengta, SITREP KV',
        all: 'Greita gynyba: sektoriai pagal laikrodį, KS – tikėtina kontratakos kryptis. Šaudmenų perskirstymas, sužeistieji, iškritusių vadų pakeitimas, belaisviai ir paimti daiktai.',
        groups: {
          sturm: 'Užimti sektorių OBJ, kratyti priešą ir pozicijas (dokumentai, žemėlapiai, ryšio priemonės).',
          param: 'Persikelti į OBJ, užimti sektorių (KS – kontratakos kryptis).',
          rez: 'Užimti sektorių arba saugoti belaisvius.'
        },
        roles: {
          BV: 'Paskirsto sektorius, LACE ir SITREP KV, ruošiasi tęsti užduotį.',
          BVP: 'Surenka LACE, perskirsto šaudmenis, belaisviai, MEDEVAC.',
          RYS: 'SITREP KV, NU taikiniai kontratakos keliuose.',
          PAR: 'Sužeistieji, MEDEVAC per BV.',
          SKV: 'LACE BV per 5 min.'
        }
      }
    ]
  },

  pasala: {
    label: 'Pasala',
    groups: { naik: 'Naikinimo grupė', param: 'Paramos grupė', saug: 'Apsaugos grupė' },
    defaultGroups: ['naik', 'param', 'saug'],
    keyPoints: [
      'Užėmimo tvarka: apsaugos grupės → paramos grupė → naikinimo grupė.',
      'Iniciuoja tik BV – stipriausiu ginklu. Jei pasala aptikta – iniciuoja bet kuris.',
      'Ugnies nutraukimas ir perkėlimas – tik signalu.',
      'Atsitraukimas atvirkštine tvarka: naikinimo → paramos → apsaugos grupė.',
      'ORP – skaičiuotė, LACE, žygis atgal kitu keliu.'
    ],
    steps: [
      {
        id: 'p1',
        name: 'Pasiruošimas',
        start: 'Gavus WARNO / įsakymą',
        end: 'PCI baigtas, išvykimas',
        all: 'Išklausyti įsakymą. Žinoti: ORP, naikinimo zoną, savo grupę, signalus (iniciavimas, ugnies nutraukimas, kratymas, atsitraukimas), slaptažodį, CCP. Treniruotės: užėmimas tyliai, iniciavimas, ugnies perkėlimas, kratymas, atsitraukimas. PCC: niekas neskamba (pašokinėti), maskavimas.',
        groups: {
          naik: 'Treniruoti iniciavimą, kratymą poromis, belaisvių ir sužeistųjų tvarką.',
          param: 'Treniruoti KS sektorius ir ribas, ugnies perkėlimą signalu.',
          saug: 'Treniruoti perspėjimo signalus ir atsitraukimą į ORP.'
        },
        roles: {
          BV: 'PVP, kovinis įsakymas, treniruotės, signalų lentelė, backbrief.',
          BVP: 'Šaudmenys, vanduo, belaisvių priemonės, PCI.',
          RYS: 'Stotys, signalų lentelė, ryšio patikra su kuopa.',
          PAR: 'MED krepšys, CCP ORP, sužeistųjų nešimo tvarka.',
          SKV: 'Skyriaus įsakymas, PCC, backbrief BV, grupės užduoties treniruotė.',
          GV: 'Grandies patikra, kiekvienas žino savo vietą.',
          KS: 'Kulkosvaidis, juostos, atsarginis vamzdis, naktinis taikiklis.',
          KSP: 'Juostos, vamzdis.',
          GS: 'Šūviai, užnugario zona.',
          SG: 'MED krepšys, turnikėtai pasiekiami.',
          TS: 'Taikiklis pritaikytas.',
          S: 'Ekipuotė tyli, dėtuvės pilnos, maskavimas.'
        }
      },
      {
        id: 'p2',
        name: 'Žygis į ORP',
        start: 'Išvykimas',
        end: 'Būrys ORP, apsauga 360°',
        all: 'Slaptas žygis: atstumai, rankų signalai, tyla. Sustojus – sektoriai 360°. Kontaktas – veiksmai pagal įsakymą.',
        groups: {},
        roles: {
          BV: 'Voros priekinėje dalyje: kryptis, laikas, kontroliniai taškai.',
          BVP: 'Voros gale, skaičiuotė po kiekvieno sustojimo.',
          RYS: 'Šalia BV, radijo tyla, raportai kontroliniuose taškuose.',
          PAR: 'Su BVP.',
          SKV: 'Valdo skyrių, perduoda signalus, kontroliuoja atstumus.',
          KS: 'Pasirengęs ugniai, sustojus – dengia pavojingiausią kryptį.',
          S: 'Stebėti savo sektorių, perduoti signalus atgal.'
        }
      },
      {
        id: 'p3',
        name: 'ORP ir vadų žvalgyba',
        start: 'Būrys ORP',
        end: 'BV grįžo, užduotis patikslinta',
        all: 'ORP – 360° apsauga, tyla, kuprinės paliekamos, jei taip nurodyta. Laukti BV grįžtant (slaptažodis).',
        groups: {
          saug: 'Dalis išeina su BV ir lieka stebėti pasalos vietą.'
        },
        roles: {
          BV: 'Su SKV ir apsauga į žvalgybą: naikinimo zona, grupių vietos, ribos, iniciavimo vieta. Išeidamas palieka nurodymus (kur, su kuo, kiek laiko, ką daryti negrįžus, veiksmai kontakto metu).',
          BVP: 'Vadovauja ORP: apsauga, skaičiuotė, pasiruošimas.',
          RYS: 'Ryšio patikra, lieka pagal BV nurodymą.',
          PAR: 'CCP ORP.',
          SKV: 'Su BV žvalgyboje, grįžęs – patikslina skyriui vietas ir ribas.'
        }
      },
      {
        id: 'p4',
        name: 'Pasalos vietos užėmimas',
        start: 'BV signalas judėti',
        end: 'Visos grupės pozicijose',
        all: 'Užimama tyliai tokia tvarka: 1) apsaugos grupės, 2) paramos grupė, 3) naikinimo grupė. Pozicijas ir ribas parodo SKV. Į naikinimo zoną neiti.',
        groups: {
          saug: 'Pirmi: užimti apsaugos postus abiejuose flangų keliuose, pranešti „pozicijoje“.',
          param: 'Antri: užimti paramos poziciją, KS sektoriai ir ribos pažymėtos.',
          naik: 'Paskutiniai: užimti liniją, ribos pažymėtos, kiekvienas žino savo sektorių naikinimo zonoje.'
        },
        roles: {
          BV: 'Kontroliuoja užėmimą, užima iniciavimo vietą prie naikinimo grupės.',
          BVP: 'ORP arba su naikinimo grupe (pagal įsakymą).',
          RYS: 'Šalia BV, tik perspėjimai.',
          SKV: 'Rodo kiekvienam poziciją, sektorių ir ribas, raportuoja „pozicijoje“.',
          KS: 'Sektorius su kairės ir dešinės ribomis.',
          GS: 'Pozicija su laisva užnugario zona.',
          SG: 'Žinoti, kur nešti sužeistuosius.'
        }
      },
      {
        id: 'p5',
        name: 'Laukimas',
        start: 'Visos grupės pozicijose',
        end: 'Priešas naikinimo zonoje',
        all: 'Tyla, maskavimas, nejudėti. Parengtis pagal BV. Ginklai nukreipti į sektorių, saugikliai įjungti iki iniciavimo.',
        groups: {
          saug: 'Pastebėjus priešą – perspėti BV: kiek, iš kur, ar ne per didelis. Praleisti priešą į naikinimo zoną.',
          param: 'Stebėti savo sektorių, laukti iniciavimo.',
          naik: 'Stebėti savo sektorių, laukti iniciavimo.'
        },
        roles: {
          BV: 'Sprendžia: pulti ar praleisti. Per didelį priešą praleisti ir SALUTE KV.',
          RYS: 'Radijo tyla, tik perspėjimai.',
          PAR: 'Pasiruošęs CCP.'
        }
      },
      {
        id: 'p6',
        name: 'Iniciavimas ir ugnis',
        start: 'BV iniciavimas',
        end: 'Signalas nutraukti / perkelti ugnį',
        all: 'Iniciuoja BV stipriausiu ginklu (mina, KS). Iškart visi šaudo į savo sektorių naikinimo zonoje. Jei pasala aptikta anksčiau – iniciuoja bet kuris.',
        groups: {
          naik: 'Ugnis į savo sektorių, signalu – nutraukti.',
          param: 'Ugnis per visą naikinimo zoną, signalu – perkelti už zonos.',
          saug: 'Neleisti priešui ateiti iš flangų, pranešti apie pastiprinimą.'
        },
        roles: {
          BV: 'Inicijuoja, valdo ugnį, signalas nutraukti ir perkelti ugnį.',
          RYS: 'Kontakto raportas KV.',
          KS: 'Ilgos serijos per zoną, ribų nepažeisti.',
          GS: 'Pirmiausia – technika ir sunkieji ginklai.',
          TS: 'Vadai ir kulkosvaidininkai.'
        }
      },
      {
        id: 'p7',
        name: 'Kratymas',
        start: 'Ugnis nutraukta / perkelta',
        end: 'BV signalas atsitraukti',
        all: 'Kratymą atlieka naikinimo grupė, kiti dengia. Laikas ribotas (BV nustato).',
        groups: {
          naik: 'Pereiti zoną linija, priešas nukenksminamas. Kratymas poromis (vienas dengia, kitas krato): dokumentai, žemėlapiai, ryšio priemonės, ginklai. Belaisviai: kratyti, tyla, atskirti, saugoti, skubiai išvesti.',
          param: 'Ugnis už zonos, dengti kratymą.',
          saug: 'Stebėti prieigas, perspėti.'
        },
        roles: {
          BV: 'Riboja laiką, sprendžia, ką sunaikinti vietoje.',
          BVP: 'Belaisviai, paimti daiktai, sužeistieji.',
          RYS: 'SALUTE KV.',
          PAR: 'Sužeistieji – PMP, ruošti nešimą į ORP.',
          SG: 'Savo skyriaus sužeistieji – PMP vietoje.'
        }
      },
      {
        id: 'p8',
        name: 'Atsitraukimas į ORP',
        start: 'BV signalas atsitraukti',
        end: 'Visi ORP',
        all: 'Atsitraukiama atvirkštine tvarka: naikinimo, paramos, apsaugos grupės. Skaičiuotė kiekvienoje grupėje.',
        groups: {
          naik: 'Atsitraukia pirmi, su sužeistaisiais ir paimtais daiktais.',
          param: 'Atsitraukia, kai išėjo naikinimo grupė; dengia.',
          saug: 'Paskutiniai, gavę signalą; dengia atsitraukimą.'
        },
        roles: {
          BV: 'Kontroliuoja atsitraukimą, NU persekiojimo kelyje.',
          BVP: 'ORP – priima ir skaičiuoja.',
          SKV: 'Skaičiuotė skyriuje prieš judant.'
        }
      },
      {
        id: 'p9',
        name: 'ORP: reorganizacija ir grįžimas',
        start: 'Visi ORP',
        end: 'Grįžę, SITREP KV',
        all: 'Skaičiuotė, šaudmenų perskirstymas, kuprinės. Žygis atgal kitu keliu.',
        groups: {},
        roles: {
          BV: 'Raportas KV, sprendimas dėl tolesnių veiksmų.',
          BVP: 'Skaičiuotė, LACE iš SKV, šaudmenų perskirstymas.',
          RYS: 'SITREP KV.',
          PAR: 'Sužeistieji – MEDEVAC per BV.',
          SKV: 'LACE BV: vanduo, šaudmenys, nuostoliai, įranga.'
        }
      }
    ]
  }
};

export const drillOf = (type) => DRILLS[type] || null;
export const groupLabel = (type, g) => DRILLS[type]?.groups?.[g] || '';

export function defaultGroups(type, squadIds = ['s1', 's2', 's3']) {
  const d = DRILLS[type];
  if (!d) return {};
  return Object.fromEntries(squadIds.map((id, i) => [id, d.defaultGroups[i] || d.defaultGroups[d.defaultGroups.length - 1]]));
}

export function stepOf(type, stepId) {
  return DRILLS[type]?.steps.find((s) => s.id === stepId) || null;
}

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v && String(v).trim()));

export function phasesFromDrill(type, groups) {
  const d = DRILLS[type];
  if (!d) return [];
  return d.steps.map((st) => ({
    id: st.id,
    step: st.id,
    name: st.name,
    start: st.start,
    end: st.end,
    enemy: '',
    actions: st.all,
    tasks: clean({ ...Object.fromEntries(Object.entries(groups).map(([u, g]) => [u, st.groups?.[g] || ''])), ...st.roles }),
    fires: '',
    engineer: '',
    myLocation: ''
  }));
}

// Kai BV pakeičia skyriaus grupę – perrašo to skyriaus užduotis, jei jos nebuvo keistos ranka
export function reassignGroup(mission, unitId, newGroup) {
  const oldGroup = mission.groups?.[unitId];
  mission.groups = { ...(mission.groups || {}), [unitId]: newGroup };
  for (const ph of mission.phases || []) {
    const st = stepOf(mission.type, ph.step);
    if (!st) continue;
    const cur = (ph.tasks || {})[unitId] || '';
    const wasDefault = !cur.trim() || cur === (st.groups?.[oldGroup] || '');
    if (!wasDefault) continue;
    ph.tasks ||= {};
    const txt = st.groups?.[newGroup] || '';
    if (txt) ph.tasks[unitId] = txt;
    else delete ph.tasks[unitId];
  }
  return mission;
}

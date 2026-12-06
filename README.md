# BŪRYS

Būrio valdymo programėlė (PWA) pratyboms: misija, rolės, sudėtis, ryšiai, žemėlapis, aprūpinimas ir raportai. Veikia be interneto, o kai internetas yra – atsinaujina pati.

**Tik mokymams.** Nenaudoti įslaptintai informacijai.

## Kaip tai veikia

- **Viskas telefone.** Programėlė įsidiegia į pradžios ekraną ir veikia be ryšio. Paskutinė misijos, sudėties, slaptažodžių ir žemėlapio versija visada lieka telefone.
- **Vienas užšifruotas paketas.** BV sukuria būrį – sugeneruojamas 256 bitų raktas. Visi būrio duomenys keliauja tik užšifruoti (AES-256-GCM). Raktas yra tik kvietimo nuorodos `#` dalyje, kuri į jokį serverį nesiunčiama.
- **Kvietimai.** BV kiekvienam kariui sugeneruoja asmeninę nuorodą arba QR. Atidaręs ją karys automatiškai gauna savo rolę.
- **Sinchronizacija.** Paketas skelbiamas į šio repo šaką `data` (`p/<id>.burys`). Kiti jį parsisiunčia iš `raw.githubusercontent.com` kas 5 min., kai yra internetas. Be interneto – paketo failas per Signal arba pakeitimų kodas / QR.
- **Hierarchija.** BV tvarko viską. Skyriaus vadas – savo skyrių (grandys, rolės, šaukiniai). BVP – personalo statusą, šaudmenis, inventorių ir pranešimus. Ryšininkas – ryšius. Kiekvienas skelbia tik savo dalį; sujungiama pagal naujausią kiekvienos dalies versiją.

## Kovinis įsakymas

Įsakymas pildomas pagal LKA būrio vado formą: antraštė, įvadas (motyvacija, saugumas, susėdimas, OBTF, maketas, organizacinė struktūra), orų / vietovės (OAKOC) / civilių (ASCOPE) analizė faktais ir išvadomis, 1–5 punktai ir vykdymo apibendrinimas. Prie kiekvieno lauko – „?“ su paaiškinimu ir pavyzdžiu. Užduotys skyriams, koordinaciniai taškai (iš žemėlapio) ir ryšių duomenys surenkami automatiškai. Yra pavyzdiniai įsakymai gynybai, puolimui ir pasalai (Redaguoti → Užpildyti pavyzdžiu, taip pat bibliotekoje).

## Pirmas kartas būrio vadui

Sukūrus būrį atsidaro vedlys: būrio pavadinimas ir skyrių skaičius → BVP, ryšininkas, paramedikas → skyrių sąrašai (pirmas – SKV, kiti du – grandžių vadai, rolę galima nurodyti po kablelio) → užduoties tipas → bendras kvietimo QR.

## Keli įrenginiai ir prisijungimas

- **Kitas įrenginys:** Nustatymai → „Rodyti mano prisijungimo QR“ – nuskenavus kitame telefone ar planšetėje būsi tas pats karys (BV – ir su skelbimo teise).
- **Prisijungimas kodu:** BV Nustatymuose įjungia slaptažodį – gaunamas būrio kodas (pvz. ZZS-ZD3). Bet kuriame įrenginyje: „Prisijungti kodu ir slaptažodžiu“ → pasirenki save. Repo guli tik slaptažodžiu (PBKDF2, 600 000 kartų) užšifruotas būrio raktas faile `l/<KODAS>.json` (`data` šakoje). Pakeitus būrio raktą prisijungimas kodu išjungiamas, kol BV nustatys slaptažodį iš naujo.

## Žemėlapis kariams

- Visi mato BV žemėlapį. Kiekvienas gali pridėti savo žymes: „Tik man“ (lieka telefone), SKV – ir „Mano skyriui“ (matys visi), BV – „Visam būriui“.
- **Operacijos blokas:** BV Sluoksniuose pažymi reikalingus 1 km kvadratus (gali „Užpildyti stačiakampį“). Visiems žemėlapis atsidaro ties bloku, už jo – patamsinta. Kiekvienas gali bloką parsisiųsti naudoti be interneto (iki 16 priartinimo, lėtai – pagal nemokamų žemėlapių taisykles).

- **Perkelti, sukti, keisti dydį:** bakstelk ženklą → „Perkelti, sukti“ (savas žemėlapis – bakstelk jį arba Sluoksniuose ✥). Tempk geltoną rankenėlę – perkelti, baltą – sukti ir didinti/mažinti; tikslesniam – mygtukai po 5° ir 10 %, „Į kryžiuką“. Savas žemėlapis (skaidrė, nuotrauka) taip sulyginamas su tikru žemėlapiu.

## Demo būrys

Pradžios ekrane – „Išbandyti su demo būriu“: BV, BVP, RYŠ, PAR ir 3 skyriai po 14 karių (SV, 2 VŠ/GV, K, KP, G, GP, TŠ, ŠG, drono operatorius, šauliai), pilnas gynybos įsakymas, ryšiai ir slaptažodžiai, žemėlapis su sektoriais ir bloku, patrulis lauke, žurnalas, budėjimo grafikas. Sudėtis → karys → „Žiūrėti jo akimis“ – pamatai, ką mato kiekvienas. Vedlyje (Skyriai) – „Užpildyti pavyzdžiu“. Vardai išgalvoti.

Pareigos – pagal kario atmintinę „Būrio karių pareigybės“ (LKA JKVM, 2025-06-06).

## Vadavietė (Daugiau → Vadavietė)

- **Lauke:** „Išeina“ – kas eina (skyriai ar kariai), šaukinys, 5 punktų planas (G – kur, O – kas, T – grįš iki, W – jei negrįžta, A – veiksmai susidūrus), ryšio patikros dažnis. Kortelė rodo, kiek liko; vėluojant – raudona, laikas patikrai – geltona. Mygtukai „Ryšys“, „+30 min“, „Grįžo“ (su skaičiumi – trūkstant įspėja).
- **Žurnalas:** viskas su laiku – išėjimai, patikros, grįžimai įrašomi patys, plius greiti įrašai. Iš raporto – „Į žurnalą“. Žurnalą galima išsiųsti tekstu.
- **Budėjimas:** grafikas per kelias sekundes (pradžia, pamaina, kiek žmonių, iš kurių skyrių; išėję neįtraukiami). Kiekvienas mato savo laiką pradžios ekrane.
- Įrašus veda BV, BVP, ryšininkas, SKV ir GV – kiekvienas savo dalyje, todėl sinchronizuojant niekas nedingsta. Kiti mato.

## Pradžios ekranas

Tik tai, kas svarbu dabar: įspėjimai (vėluojanti grupė, tavo budėjimas, esi išėjęs, nauji pranešimai), laikas, kitas laikas, kiek lauke, slaptažodis, dabartinė fazė ir tavo užduotis, greiti veiksmai pagal pareigas.

## Keistis šalia be interneto

„Daugiau → Keistis šalia“: animuotas QR (veikia tarp iPhone ir Android) arba failas per Quick Share / Bluetooth / AirDrop. Jei gavusiojo telefone kas nors naujesnio, jo QR atsiranda pats – lieka naujausia kiekvienos dalies versija. Tiesioginio Bluetooth ryšio naršyklės programėlės neleidžia. Turintiems skelbimo raktą pakeitimai paskelbiami automatiškai, kai yra internetas.

## BV testavimas

Sudėtis → karys → „Žiūrėti jo akimis“ (arba Nustatymai): programa rodoma taip, kaip ją mato tas karys. Grįžti – geltona juosta apačioje.

## Raportai balsu

Prie kiekvieno raporto – „Kaip perduoti balsu“: kam – aš (šaukinys) – tekstas (po 3 eilutes su „Pertrauka“) – „Klausau“, gavėjas atsako „Supratau, baigiau“. „Kaip tarti (NATO)“ – kodai ir koordinatės NATO abėcėle. Žodyne – „Radijo procedūra“ (kvietimo tvarka, pavyzdys, procedūriniai žodžiai) ir visa NATO abėcėlė.

## Slaptažodžiai

Kiekvienas slaptažodis galioja nuo savo pradžios iki kito pradžios (pvz. vienas iki vidurnakčio, kitas po). Prie slaptažodžio galima pridėti vaizdinį – nuotraukas, kaip rodomas klausimas ir atsakymas.

## Žodynas

„Daugiau → Žodynas“ – santrumpos ir terminai. Tekstuose pabrauktą santrumpą galima bakstelti.

## Eiga – kas ką daro

Gynyba, puolimas ir pasala turi standartines eigas (`src/lib/eigos.js`):

- **Gynyba (8):** pasiruošimas → rekognoskuotė ir užėmimas → pozicijų įrengimas (darbų eiliškumas) → gynyba ir stebėjimas → priešo artėjimas → atakos atrėmimas → kontrataka / atsitraukimas → įsitvirtinimas ir reorganizacija.
- **Puolimas (7):** susitelkimo rajonas → žvalgyba → judėjimas į LD → manevras → išsidėstymas → šturmas → įsitvirtinimas ir reorganizacija.
- **Pasala (9):** pasiruošimas → žygis į ORP → ORP ir vadų žvalgyba → užėmimas (apsauga → parama → naikinimas) → laukimas → iniciavimas ir ugnis → kratymas → atsitraukimas → ORP reorganizacija.

Kiekviename žingsnyje yra tekstas visiems, kiekvienai grupei (pvz. naikinimo / paramos / apsaugos) ir kiekvienai rolei (BV, BVP, RYŠ, PAR, SKV, GV, KS, GS, ŠG, TŠ, Š). BV pasirenka misijos tipą, paskiria skyriams grupes ir pataiso tekstus. Karys pradžios ekrane mato **dabartinę fazę ir tik savo užduotis**, o skiltyje „Eiga“ – visą tvarką ir „Mokytis“ režimą. Dabartinę fazę visiems keičia BV; kiekvienas gali pasislinkti ir savo telefone, pvz. išgirdęs per radiją.

## Rolių vaizdai

| Rolė | Ką mato / daro |
| --- | --- |
| Visi | „Aš“: rolė, užduotys pagal fazes, dabartinis slaptažodis, kitas laikas su atgaline atskaita, pareigos, patikra prieš išvykstant |
| BV | Sudėtis ir kvietimai, misijos redagavimas (gynyba / puolimas / pasala šablonai pagal FCORD), ryšiai, žemėlapis, pranešimai, biblioteka, skelbimas |
| Skyriaus vadas | Savo skyrius: kariai, grandys, specialybės; pakeitimai skelbiami arba siunčiami BV kodu |
| BVP | Personalo statusas (kovinė galia %, SITREP F1), šaudmenų statusas, daiktai ir rezervas, LOGREQ |
| Paramedikas | Sužeistųjų kortelės (MIST, turnikėto laikas), MEDEVAC iš pažymėtų |
| Ryšininkas | PACE, dažniai, šaukiniai, slaptažodžiai, kodiniai žodžiai ir taškai |

Raportai (visiems): SALUTE, SITRAP, MEDEVAC (9 eilutės), LOGASREQ, ugnies iškvietimas – pagal LK formas, tekstas kopijuojamas į Signal.

Žemėlapis: topo / palydovas / OSM arba be pagrindo, MGRS, GPS, atstumas ir azimutas (tūkstantosiomis, 6400).

- **Ženklai rankiniu būdu.** Taškai (objektas, sava pozicija, BVG, SP, kontrolinis taškas, RP/ORP, CCP, aprūpinimas, NU taikinys, priešas, kliūtis), linijos (kontaktinė, PL, LD, LOA, riba, žygio ir žvalgybos maršrutai su rodykle, atakos ašis, priešo kryptis, kliūčių linija) ir zonos (OR, objekto zona, susitelkimo rajonas, sektorius, naikinimo zona, priešo rajonas). Koordinatės įvedamos ranka: pilnas MGRS, be zonos (`LA 8091 3058`), trumpai (`809 305`) arba laipsniais. Galima ir bakstelėti žemėlapyje.
- **Sluoksniai:** bendras, valdymo linijos, žvalgyba, priešas, ugnis, logistika/MED – kiekvienas karys gali juos slėpti savo telefone.
- **MGRS / UTM tinklelis:** 1 km linijos su numeriais (arti), 10 km ir 100 km toliau, 100 km kvadrato pavadinimas. Bakstelėjus koordinates viršuje – MGRS / UTM / laipsniai.
- **Mano koordinačių rinkiniai:** asmeniniai taškų sąrašai (tik telefone), įvedami ranka, iš žemėlapio ar įklijuojant sąrašą („Pavadinimas; 35U LA 80916 30589“). BV gali perkelti į bendrą žemėlapį.
- **Vietos parinkimas žemėlapyje:** kiekviename koordinačių lauke (SALUTE, MEDEVAC, ugnies iškvietimas) – „Mano GPS“ arba „Žemėlapyje“: kryžiukas, bakstelėjimas arba ženklas iš sąrašo. Ugnies iškvietime POLAR ir SHIFT duomenys (kryptis tūkstantosiomis pagal tinklelį, atstumas, left/right, add/drop) apskaičiuojami automatiškai nuo stebėtojo vietos.
- **Savi žemėlapiai:** BV įkelia kelias nuotraukas ar skaidres (topo lapą, C priedą, schemą) ir pririša jas prie koordinačių – dviem kampais arba dviem žinomais taškais. Paveikslėliai šifruojami ir keliauja atskirais failais, telefone veikia be interneto.

## Paleidimas (vieną kartą)

1. Šiame repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Kiekvienas `master` (numatytosios) šakos atnaujinimas automatiškai paskelbia programėlę adresu `https://<savininkas>.github.io/<repo>/`.
3. BV telefone: atidaryk adresą → „Bendrinti“ → „Į pradžios ekraną“ (iPhone) arba „Įdiegti programą“ (Android).
4. BV programėlėje: **Daugiau → Sinchronizacija → Skelbimas internetu** – įvesk GitHub raktą (fine-grained token tik šiam repo, *Contents: Read and write*).

## Biblioteka

Bendra medžiaga – `src/library/*.md` (vieša, nes repo viešas). Būrio medžiagą BV prideda programėlėje (**Daugiau → Biblioteka → Pridėti**) – ji keliauja užšifruotame pakete.

## Kūrimas

```bash
npm install
npm run dev      # vystymas
npm run build    # gamybinė versija į dist/
```

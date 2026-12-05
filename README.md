# BŪRYS

Būrio valdymo programėlė (PWA) pratyboms: misija, rolės, sudėtis, ryšiai, žemėlapis, aprūpinimas ir raportai. Veikia be interneto, o kai internetas yra – atsinaujina pati.

**Tik mokymams.** Nenaudoti įslaptintai informacijai.

## Kaip tai veikia

- **Viskas telefone.** Programėlė įsidiegia į pradžios ekraną ir veikia be ryšio. Paskutinė misijos, sudėties, slaptažodžių ir žemėlapio versija visada lieka telefone.
- **Vienas užšifruotas paketas.** BV sukuria būrį – sugeneruojamas 256 bitų raktas. Visi būrio duomenys keliauja tik užšifruoti (AES-256-GCM). Raktas yra tik kvietimo nuorodos `#` dalyje, kuri į jokį serverį nesiunčiama.
- **Kvietimai.** BV kiekvienam kariui sugeneruoja asmeninę nuorodą arba QR. Atidaręs ją karys automatiškai gauna savo rolę.
- **Sinchronizacija.** Paketas skelbiamas į šio repo šaką `data` (`p/<id>.burys`). Kiti jį parsisiunčia iš `raw.githubusercontent.com` kas 5 min., kai yra internetas. Be interneto – paketo failas per Signal arba pakeitimų kodas / QR.
- **Hierarchija.** BV tvarko viską. Skyriaus vadas – savo skyrių (grandys, rolės, šaukiniai). BVP – personalo statusą, šaudmenis, inventorių ir pranešimus. Ryšininkas – ryšius. Kiekvienas skelbia tik savo dalį; sujungiama pagal naujausią kiekvienos dalies versiją.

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

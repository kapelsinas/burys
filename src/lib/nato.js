// NATO fonetinė abėcėlė ir skaičių tarimas radijo ryšiui
export const NATO = [
  ['A', 'ALFA', 'AL-fa'], ['B', 'BRAVO', 'BRA-vo'], ['C', 'CHARLIE', 'ČAR-li'], ['D', 'DELTA', 'DEL-ta'], ['E', 'ECHO', 'E-ko'],
  ['F', 'FOXTROT', 'FOKS-trot'], ['G', 'GOLF', 'GOLF'], ['H', 'HOTEL', 'ho-TEL'], ['I', 'INDIA', 'IN-di-a'], ['J', 'JULIETT', 'DŽIU-li-et'],
  ['K', 'KILO', 'KI-lo'], ['L', 'LIMA', 'LI-ma'], ['M', 'MIKE', 'MAIK'], ['N', 'NOVEMBER', 'no-VEM-ber'], ['O', 'OSCAR', 'OS-kar'],
  ['P', 'PAPA', 'pa-PA'], ['Q', 'QUEBEC', 'ke-BEK'], ['R', 'ROMEO', 'RO-me-o'], ['S', 'SIERRA', 'si-E-ra'], ['T', 'TANGO', 'TAN-go'],
  ['U', 'UNIFORM', 'JU-ni-form'], ['V', 'VICTOR', 'VIK-tor'], ['W', 'WHISKEY', 'UIS-ki'], ['X', 'X-RAY', 'EKS-rei'], ['Y', 'YANKEE', 'JAN-ki'], ['Z', 'ZULU', 'ZU-lu']
];
export const DIGITS = [
  ['0', 'ZERO', 'ZI-ro'], ['1', 'ONE', 'UAN'], ['2', 'TWO', 'TU'], ['3', 'THREE', 'TRI'], ['4', 'FOUR', 'FO-er'],
  ['5', 'FIVE', 'FAIF'], ['6', 'SIX', 'SIKS'], ['7', 'SEVEN', 'SE-ven'], ['8', 'EIGHT', 'EIT'], ['9', 'NINE', 'NAI-ner']
];
// Lietuviškos raidės – tariamos kaip artimiausios lotyniškos (Č → C, Š → S…)
const LT = { Ą: 'A', Č: 'C', Ę: 'E', Ė: 'E', Į: 'I', Š: 'S', Ų: 'U', Ū: 'U', Ž: 'Z' };
const MAP = Object.fromEntries([...NATO, ...DIGITS].map(([k, w]) => [k, w]));

export const spellChar = (c) => MAP[LT[c] || c] || '';

// Raidžių-skaičių kodus (šaukinius, koordinates, kodus) paverčia tarimu; kiti žodžiai lieka
export function spellText(text) {
  return String(text)
    .split('\n')
    .map((line) =>
      line.replace(/\b(?=[A-ZĄČĘĖĮŠŲŪŽ0-9-]*\d|[A-ZĄČĘĖĮŠŲŪŽ]{2,4}\b)[A-ZĄČĘĖĮŠŲŪŽ0-9]{1,}(?:-[A-ZĄČĘĖĮŠŲŪŽ0-9]+)*\b/g, (tok) =>
        tok
          .split('')
          .map((c) => (c === '-' ? '–' : spellChar(c) || c))
          .join(' ')
      )
    )
    .join('\n');
}

// Raporto eilutė „ŽODIS – reikšmė“: žodis (ALFA, LIMA…) paliekamas, tarimas – tik reikšmei
export const spellLine = (l) => {
  const k = l.indexOf(' – ');
  return k > 0 && k < 30 ? `${l.slice(0, k)} – ${spellText(l.slice(k + 3))}` : spellText(l);
};
export const spellReport = (text) => String(text).split('\n').map(spellLine).join('\n');

// Procedūriniai žodžiai: [lietuviškai, angliškai (NATO ACP 125), reikšmė]
export const PROWORDS = [
  ['AŠ', 'THIS IS', 'Po jo – tavo šaukinys (A1, aš B2…)'],
  ['KLAUSAU', 'OVER', 'Baigiau kalbėti, laukiu atsakymo'],
  ['BAIGIAU', 'OUT', 'Pokalbis baigtas, atsakymo nereikia'],
  ['SUPRATAU', 'ROGER', 'Gavau ir supratau'],
  ['VYKDYSIU', 'WILCO', 'Supratau ir vykdysiu'],
  ['KARTOK', 'SAY AGAIN', 'Pakartok (galima: „kartok viską po …“)'],
  ['PERTRAUKA', 'BREAK', 'Trumpa pauzė ilgame pranešime'],
  ['LAUK', 'WAIT', 'Palauk, tuoj atsakysiu'],
  ['TAISAU', 'CORRECTION', 'Suklydau, teisingai yra…']
];

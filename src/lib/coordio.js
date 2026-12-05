// Koordinačių importas / eksportas: programėlės CoordinatesExport zip ir GPX.
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';
import { toMGRS, parseCoord } from './geo.js';
import { randomId } from './crypto.js';

const pad = (n) => String(n).padStart(2, '0');
function isoLocal(d = new Date()) {
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${pad(Math.floor(Math.abs(off) / 60))}${pad(Math.abs(off) % 60)}`;
}

function guessKind(name) {
  const n = name.toUpperCase();
  if (/^AO/.test(n)) return 'AO';
  if (/OBJ/.test(n)) return 'OBJ';
  if (/CCP|SSV/.test(n)) return 'CCP';
  if (/BVG/.test(n)) return 'BVG';
  if (/^SP/.test(n)) return 'SP';
  if (/^AA\d|^NU/.test(n)) return 'NU';
  if (/ORP/.test(n)) return 'ORP';
  if (/ATT|LD/.test(n)) return 'ATT';
  return 'KT';
}

// Sugrupuoja taškus: "AO 1".."AO 4" -> viena zona AO
export function pointsToFeatures(points) {
  const groups = new Map();
  const singles = [];
  for (const p of points) {
    const m = p.name.match(/^(.*?)[\s_-]*(\d{1,2})$/);
    if (m && m[1]) {
      const g = m[1].trim();
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push({ ...p, idx: +m[2] });
    } else singles.push(p);
  }
  const feats = [];
  for (const [g, pts] of groups) {
    if (pts.length >= 3 && /^AO|OR|ZONA|AREA/i.test(g)) {
      pts.sort((a, b) => a.idx - b.idx);
      feats.push({ id: randomId(4), type: 'area', kind: 'AO', name: g, coords: pts.map((p) => [p.lat, p.lon]), note: '' });
    } else {
      for (const p of pts) singles.push(p);
    }
  }
  for (const p of singles) feats.push({ id: randomId(4), type: 'point', kind: guessKind(p.name), name: p.name, coords: [[p.lat, p.lon]], note: p.note || '' });
  return feats;
}

export async function importCoordinateFile(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  const points = [];
  if (name.endsWith('.zip')) {
    const files = unzipSync(buf);
    for (const [fn, data] of Object.entries(files)) {
      if (!/set-\d+\.json$/.test(fn)) continue;
      const j = JSON.parse(strFromU8(data));
      const arr = j.pointInfoArray || [];
      const names = arr[0] || [];
      const coords = arr[2] || [];
      for (let i = 0; i < coords.length; i++) {
        const [lat, lon] = String(coords[i]).split(',').map(Number);
        if (!isFinite(lat) || !isFinite(lon)) continue;
        let nm = String(names[i] || '').replace(/^#:\s*/, '').trim();
        if (!nm || /^\d+$/.test(nm)) nm = `Taškas ${nm || i + 1}`;
        points.push({ name: nm, lat, lon });
      }
    }
  } else if (name.endsWith('.gpx') || name.endsWith('.xml')) {
    const doc = new DOMParser().parseFromString(strFromU8(buf), 'application/xml');
    doc.querySelectorAll('wpt').forEach((w, i) => {
      points.push({ name: w.querySelector('name')?.textContent || `Taškas ${i + 1}`, lat: +w.getAttribute('lat'), lon: +w.getAttribute('lon'), note: w.querySelector('desc')?.textContent || '' });
    });
  } else {
    // tekstas: "Pavadinimas; koordinatės" eilutėmis
    strFromU8(buf).split(/\r?\n/).forEach((line, i) => {
      const parts = line.split(/[;\t]/);
      const c = parseCoord(parts[parts.length - 1]);
      if (c) points.push({ name: parts.length > 1 ? parts[0].trim() : `Taškas ${i + 1}`, ...c });
    });
  }
  return points;
}

export function featuresToPoints(features) {
  const pts = [];
  for (const f of features) {
    if (f.type === 'point') pts.push({ name: f.name, lat: f.coords[0][0], lon: f.coords[0][1] });
    else f.coords.forEach((c, i) => pts.push({ name: `${f.name} ${i + 1}`, lat: c[0], lon: c[1] }));
  }
  return pts;
}

// Ta pati struktūra kaip programėlės eksportas (manifest.json + set-0001.json)
export function exportCoordinateZip(features, title = 'BŪRYS') {
  const pts = featuresToPoints(features);
  const now = new Date();
  const full = `[${isoLocal(now)}] ${title}`;
  const arr = [[], [], [], [], [], [], [], [], []];
  pts.forEach((p, j) => {
    arr[0].push(p.name);
    arr[1].push(toMGRS(p.lat, p.lon));
    arr[2].push(`${p.lat.toFixed(6)},${p.lon.toFixed(6)},0.005000,0.006502`);
    arr[3].push('8');
    arr[4].push(isoLocal(new Date(now.getTime() + j * 1000)));
    arr[5].push('');
    arr[6].push('');
    arr[7].push('{}');
    arr[8].push('');
  });
  const d = (o) => JSON.stringify(o, null, 2).replace(/": /g, '" : ') + '\n';
  const manifest = { exportedAt: isoLocal(now), count: 1, sets: [{ title: full, filename: 'set-0001.json', timestamp: isoLocal(now), summary: `${pts.length} objects – 📌${pts.length}` }], version: 1 };
  return zipSync({ 'manifest.json': strToU8(d(manifest)), 'set-0001.json': strToU8(d({ nameInfoArray: [full], pointInfoArray: arr })) });
}

export function exportGPX(features, title = 'BŪRYS') {
  const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', `<gpx version="1.1" creator="BURYS" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${esc(title)}</name></metadata>`];
  for (const f of features) {
    if (f.type === 'point') lines.push(`<wpt lat="${f.coords[0][0]}" lon="${f.coords[0][1]}"><name>${esc(f.name)}</name><desc>${esc(toMGRS(f.coords[0][0], f.coords[0][1]))}</desc></wpt>`);
  }
  for (const f of features) {
    if (f.type !== 'point') {
      const pts = f.type === 'area' ? [...f.coords, f.coords[0]] : f.coords;
      lines.push(`<trk><name>${esc(f.name)}</name><trkseg>${pts.map((c) => `<trkpt lat="${c[0]}" lon="${c[1]}"/>`).join('')}</trkseg></trk>`);
    }
  }
  lines.push('</gpx>');
  return lines.join('\n');
}

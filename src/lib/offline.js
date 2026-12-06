// Žemėlapio plytelės blokui – parsisiunčiamos iš anksto ir laikomos atskiroje talpykloje.
// Mandagiai: iki 16 priartinimo, po 2 vienu metu, su pauzėmis (nemokamų serverių taisyklės).
import L from 'leaflet';
import { BASES } from './mapdraw.js';

export const BLOCK_CACHE = 'burys-block';
export const MAX_Z = 16;
const lon2x = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z);
const lat2y = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};

export function tileUrls(bounds, base, zMin = 11, zMax = 15) {
  const b = BASES[base];
  if (!b?.url || !bounds) return [];
  const subs = b.opts.subdomains ? String(b.opts.subdomains).split('') : ['a'];
  const out = [];
  for (let z = zMin; z <= Math.min(zMax, MAX_Z, b.opts.maxZoom || 19); z++) {
    const x0 = lon2x(bounds.getWest(), z);
    const x1 = lon2x(bounds.getEast(), z);
    const y0 = lat2y(bounds.getNorth(), z);
    const y1 = lat2y(bounds.getSouth(), z);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push(L.Util.template(b.url, { s: subs[Math.abs(x + y) % subs.length], x, y, z, r: '' }));
  }
  return out;
}

export const estimateMB = (n, base) => ((n * (base === 'sat' ? 28 : 18)) / 1024).toFixed(n > 200 ? 0 : 1);

export async function cachedCount(urls) {
  try {
    const c = await caches.open(BLOCK_CACHE);
    let n = 0;
    for (const u of urls) if (await c.match(u)) n++;
    return n;
  } catch {
    return 0;
  }
}

export async function downloadTiles(urls, onProgress, isCancelled = () => false) {
  const c = await caches.open(BLOCK_CACHE);
  let i = 0;
  let done = 0;
  let fail = 0;
  const worker = async () => {
    while (i < urls.length && !isCancelled()) {
      const url = urls[i++];
      try {
        if (!(await c.match(url))) {
          const r = await fetch(url, { mode: 'cors', credentials: 'omit' });
          if (r.ok) await c.put(url, r);
          else fail++;
          await new Promise((res) => setTimeout(res, 120));
        }
      } catch {
        fail++;
      }
      done++;
      onProgress(done, fail);
    }
  };
  await Promise.all([worker(), worker()]);
  return { done, fail };
}

export async function cachedTile(url) {
  try {
    const c = await caches.open(BLOCK_CACHE);
    const r = await c.match(url);
    return r ? await r.blob() : null;
  } catch {
    return null;
  }
}

export async function clearBlockCache() {
  try {
    await caches.delete(BLOCK_CACHE);
  } catch {}
}

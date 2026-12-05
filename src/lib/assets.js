// Žemėlapių paveikslėliai: saugomi telefone (IndexedDB), į GitHub keliauja užšifruoti atskirais failais.
import { get, set, del } from 'idb-keyval';
import { getState, setState } from './store.js';
import { sealBytes, openBytes } from './crypto.js';

const K = (id) => `burys:asset:${id}`;
const listeners = new Set();
export const onAssetsChanged = (f) => (listeners.add(f), () => listeners.delete(f));
const changed = () => listeners.forEach((f) => f());

export async function getAsset(id) {
  try {
    return (await get(K(id))) || null;
  } catch {
    return null;
  }
}

export async function putAsset(id, blob) {
  await set(K(id), blob);
  changed();
}

export async function delAsset(id) {
  await del(K(id));
  changed();
}

export const overlaysOf = (pkg) => pkg?.sections?.map?.data?.overlays || [];

// Visi paketo paveikslėliai: savi žemėlapiai ir vaizdinių slaptažodžių nuotraukos
export function assetRefs(pkg) {
  const pw = (pkg?.sections?.comms?.data?.passwords || []).flatMap((p) => [p.visual?.q, p.visual?.a].filter(Boolean).map((id) => ({ id, name: 'vaizdinis slaptažodis' })));
  return [...overlaysOf(pkg), ...pw];
}

// Sumažina nuotrauką, kad telefonas ir sinchronizacija nesusprogtų
export async function prepareImage(file, maxSide = 4096) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
  return { blob, w, h };
}

export function assetUrl(updateUrl, pkgId, id) {
  if (!updateUrl) return '';
  return updateUrl.replace(/\/p\/[^/?#]+\.burys(\?.*)?$/, `/p/${pkgId}-a/${id}.burys`);
}

export async function sealAsset(ov) {
  const s = getState();
  const blob = await getAsset(ov.id);
  if (!blob) throw new Error('Paveikslėlio šiame telefone nėra');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return sealBytes({ kind: 'asset', pkgId: s.pkg.id, id: ov.id, mime: blob.type || 'image/jpeg' }, bytes, s.key);
}

export async function importAssetText(text, keyOverride) {
  const s = getState();
  const { header, bytes } = await openBytes(text, keyOverride || s.key);
  if (header.kind !== 'asset') throw new Error('Nežinomas failas');
  if (s.pkg && header.pkgId !== s.pkg.id) throw new Error('Šis žemėlapis skirtas kitam būriui');
  await putAsset(header.id, new Blob([bytes], { type: header.mime || 'image/jpeg' }));
  return header.id;
}

let fetching = false;
export async function fetchMissingAssets() {
  const s = getState();
  if (fetching || !s.pkg || !s.updateUrl || !navigator.onLine) return 0;
  fetching = true;
  let n = 0;
  try {
    for (const ov of assetRefs(s.pkg)) {
      if (await getAsset(ov.id)) continue;
      const url = assetUrl(s.updateUrl, s.pkg.id, ov.id);
      if (!url) continue;
      try {
        const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) continue;
        await importAssetText(await res.text());
        setState({ assetsUp: { ...(getState().assetsUp || {}), [ov.id]: true } });
        n++;
      } catch (e) {
        console.warn('Žemėlapio parsisiųsti nepavyko', ov.name, e.message);
      }
    }
  } finally {
    fetching = false;
  }
  return n;
}

// Įkelia į GitHub tuos paveikslėlius, kurių ten dar nėra. gh – užklausų funkcija iš sync.js
export async function publishAssets(gh, { owner, repo, branch }, toB64) {
  const s = getState();
  const up = { ...(s.assetsUp || {}) };
  for (const ov of assetRefs(s.pkg)) {
    if (up[ov.id]) continue;
    const blob = await getAsset(ov.id);
    if (!blob) continue;
    const path = `p/${s.pkg.id}-a/${ov.id}.burys`;
    const sealed = await sealAsset(ov);
    const put = await gh(`/repos/${owner}/${repo}/contents/${path}`, {
      method: 'PUT',
      body: JSON.stringify({ message: `BŪRYS: žemėlapis ${ov.name}`, content: toB64(sealed), branch })
    });
    if (!put.ok && put.status !== 422) throw new Error(`Nepavyko įkelti žemėlapio „${ov.name}“ (${put.status})`);
    up[ov.id] = true;
  }
  setState({ assetsUp: up });
}

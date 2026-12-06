import { getState, setState, subscribe } from './store.js';
import { unwrapKeyWithPass, sealJSON, openJSON, b64uEncode, b64uDecode } from './crypto.js';
import { mergePackages, sectionsNewerThan } from './pkg.js';
import { strToU8, strFromU8 } from 'fflate';
import { fetchMissingAssets, publishAssets, importAssetText } from './assets.js';

// ---------- GitHub numatytieji ----------
export function detectGithub() {
  const h = location.hostname;
  if (h.endsWith('.github.io')) {
    const owner = h.split('.')[0];
    const repo = location.pathname.split('/').filter(Boolean)[0] || `${owner}.github.io`;
    return { owner, repo };
  }
  return { owner: '', repo: '' };
}

export const rawUrl = ({ owner, repo, branch }, pkgId) =>
  owner && repo ? `https://raw.githubusercontent.com/${owner}/${repo}/${branch || 'data'}/p/${pkgId}.burys` : '';

export function appBaseUrl() {
  return location.origin + location.pathname.replace(/index\.html$/, '');
}

// ---------- kvietimai ----------
export const inviteHash = (inv) => '#j=' + b64uEncode(strToU8(JSON.stringify(inv)));

export function inviteLink({ memberId, withToken }) {
  const s = getState();
  const payload = { p: s.pkg.id, k: s.key, m: memberId || undefined, u: s.updateUrl || undefined };
  if (withToken && s.gh.token) Object.assign(payload, { o: s.gh.owner, r: s.gh.repo, b: s.gh.branch, t: s.gh.token });
  return `${appBaseUrl()}#j=${b64uEncode(strToU8(JSON.stringify(payload)))}`;
}

export function parseInvite(text) {
  const m = String(text || '').match(/#j=([A-Za-z0-9_-]+)/) || String(text || '').match(/^([A-Za-z0-9_-]{40,})$/);
  if (!m) return null;
  try {
    const obj = JSON.parse(strFromU8(b64uDecode(m[1])));
    if (!obj.p || !obj.k) return null;
    return obj;
  } catch {
    return null;
  }
}

// ---------- parsisiuntimas ----------
let inflight = null;

export async function fetchUpdate({ silent = false } = {}) {
  const s = getState();
  if (!s.updateUrl || !s.key) return { ok: false, reason: 'no-url' };
  if (!navigator.onLine) {
    setState({ syncState: 'offline' });
    return { ok: false, reason: 'offline' };
  }
  if (inflight) return inflight;
  inflight = (async () => {
    if (!silent) setState({ syncState: 'syncing', syncError: '' });
    try {
      const res = await fetch(`${s.updateUrl}${s.updateUrl.includes('?') ? '&' : '?'}t=${Date.now()}`, { cache: 'no-store' });
      if (res.status === 404) {
        // Dar niekas nepaskelbė – tai ne klaida (pvz. BV dar nenustatė GitHub)
        setState({ syncState: 'unpublished', syncError: '' });
        return { ok: false, reason: 'unpublished' };
      }
      if (!res.ok) throw new Error('Serveris grąžino ' + res.status);
      const env = await openJSON(await res.text(), getState().key);
      const changed = applyEnvelope(env);
      if (env.kind === 'pkg') setState({ remoteU: sectionStamps(env.pkg) });
      setState({ syncState: 'ok', lastSync: Date.now(), syncError: '' });
      fetchMissingAssets();
      return { ok: true, changed };
    } catch (e) {
      setState({ syncState: navigator.onLine ? 'error' : 'offline', syncError: e.message });
      return { ok: false, reason: e.message };
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

// Pritaiko iššifruotą voką: pilną paketą arba dalinį atnaujinimą
export function applyEnvelope(env) {
  const s = getState();
  if (env.kind === 'pkg') {
    if (s.pkg && s.pkg.id !== env.pkg.id) throw new Error('Šis paketas skirtas kitam būriui');
    const { pkg, changed } = mergePackages(s.pkg, env.pkg);
    const metaUrl = pkg.sections.meta?.data?.updateUrl;
    setState({ pkg, ...(metaUrl && !getState().updateUrl ? { updateUrl: metaUrl } : {}) });
    return changed;
  }
  if (env.kind === 'upd') {
    if (!s.pkg || s.pkg.id !== env.pkgId) throw new Error('Šis atnaujinimas skirtas kitam būriui');
    const { pkg, changed } = mergePackages(s.pkg, { id: env.pkgId, sections: env.sections });
    setState({ pkg });
    return changed;
  }
  throw new Error('Nežinomas turinys');
}

// ---------- skelbimas į GitHub ----------
const gh = async (path, opts = {}) => {
  const { token } = getState().gh;
  const res = await fetch(`https://api.github.com${path}`, {
    ...opts,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.headers || {}) }
  });
  return res;
};

const utf8ToB64 = (txt) => {
  const bytes = strToU8(txt);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const b64ToUtf8 = (b64) => {
  const bin = atob(b64.replace(/\s/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return strFromU8(out);
};

async function ensureBranch(owner, repo, branch) {
  const r = await gh(`/repos/${owner}/${repo}/git/ref/heads/${branch}`);
  if (r.ok) return;
  const info = await gh(`/repos/${owner}/${repo}`);
  if (!info.ok) throw new Error(info.status === 404 ? 'Repo nerastas arba raktas neturi teisių' : 'GitHub klaida ' + info.status);
  const def = (await info.json()).default_branch;
  const ref = await gh(`/repos/${owner}/${repo}/git/ref/heads/${def}`);
  if (!ref.ok) throw new Error('Repo tuščias – įkelkite bent vieną failą');
  const sha = (await ref.json()).object.sha;
  const mk = await gh(`/repos/${owner}/${repo}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${branch}`, sha }) });
  if (!mk.ok && mk.status !== 422) throw new Error('Nepavyko sukurti šakos ' + branch);
}

export async function publish() {
  const s = getState();
  const { owner, repo, branch, token } = s.gh;
  if (!owner || !repo || !token) throw new Error('Nenustatytas GitHub repo arba raktas');
  if (!navigator.onLine) throw new Error('Nėra interneto');
  setState({ syncState: 'syncing', syncError: '' });
  const path = `p/${s.pkg.id}.burys`;
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      let res = await gh(`/repos/${owner}/${repo}/contents/${path}?ref=${branch}`);
      if (res.status === 404) {
        const body = await res.json().catch(() => ({}));
        if (/ref|branch|commit/i.test(body.message || '')) {
          await ensureBranch(owner, repo, branch);
          res = await gh(`/repos/${owner}/${repo}/contents/${path}?ref=${branch}`);
        }
      }
      let sha;
      if (res.ok) {
        const j = await res.json();
        sha = j.sha;
        let text = j.content ? b64ToUtf8(j.content) : null;
        if (!text) {
          const raw = await gh(`/repos/${owner}/${repo}/contents/${path}?ref=${branch}`, { headers: { Accept: 'application/vnd.github.raw+json' } });
          text = await raw.text();
        }
        try {
          applyEnvelope(await openJSON(text, s.key));
        } catch (e) {
          if (!/kitam/.test(e.message)) throw e;
          throw new Error('Repo faile kito būrio paketas');
        }
      } else if (res.status === 401 || res.status === 403) {
        throw new Error('GitHub raktas negalioja arba neturi teisių (Contents: write)');
      } else if (res.status !== 404) {
        throw new Error('GitHub klaida ' + res.status);
      }
      if (attempt === 0) {
        await publishAssets(gh, { owner, repo, branch }, utf8ToB64);
        await publishLogin({ owner, repo, branch });
      }
      const sealed = await sealJSON({ kind: 'pkg', pkg: getState().pkg }, s.key);
      const put = await gh(`/repos/${owner}/${repo}/contents/${path}`, {
        method: 'PUT',
        body: JSON.stringify({ message: `BŪRYS: atnaujinta ${new Date().toISOString()}`, content: utf8ToB64(sealed), branch, ...(sha ? { sha } : {}) })
      });
      if (put.ok) {
        setState({ syncState: 'ok', lastSync: Date.now(), lastPublished: Date.now(), syncError: '', remoteU: sectionStamps(getState().pkg) });
        return true;
      }
      if (put.status === 409 || put.status === 422) continue; // kažkas paskelbė tuo pačiu metu – kartojam
      if (put.status === 401 || put.status === 403) throw new Error('GitHub raktas neturi rašymo teisių');
      throw new Error('Nepavyko paskelbti (' + put.status + ')');
    }
    throw new Error('Nepavyko paskelbti – bandykite dar kartą');
  } catch (e) {
    setState({ syncState: 'error', syncError: e.message });
    throw e;
  }
}

export const sectionStamps = (pkg) => Object.fromEntries(Object.entries(pkg?.sections || {}).map(([k, v]) => [k, v.u || 0]));

// Sekcijos, kurių internete dar nėra. Skelbėjas mato visas, kiti – tik savo dar neišsiųstas.
export function unpublishedSections() {
  const s = getState();
  if (!s.pkg) return [];
  const remote = s.remoteU || {};
  const sent = s.sentU || {};
  return Object.entries(s.pkg.sections)
    .filter(([k, v]) => (v.u || 0) > (remote[k] || 0))
    .filter(([k, v]) => (s.gh.token ? true : v.by === s.meId && (v.u || 0) > (sent[k] || 0)))
    .map(([k]) => k);
}

export function markSent(keys) {
  const s = getState();
  const sent = { ...(s.sentU || {}) };
  for (const k of keys) sent[k] = s.pkg.sections[k]?.u || 0;
  setState({ sentU: sent });
}

// ---------- failai ir kodai ----------
export async function exportPackageText() {
  const s = getState();
  return sealJSON({ kind: 'pkg', pkg: s.pkg }, s.key);
}

export async function makeUpdateCode(sectionKeys) {
  const s = getState();
  const sections = {};
  for (const k of sectionKeys) if (s.pkg.sections[k]) sections[k] = s.pkg.sections[k];
  return sealJSON({ kind: 'upd', pkgId: s.pkg.id, from: s.meId, sections }, s.key);
}

export async function importSealed(text, keyOverride) {
  const key = keyOverride || getState().key;
  if (!key) throw new Error('Pirmiausia atidarykite kvietimo nuorodą');
  if (String(text).trim().startsWith('B2.')) {
    await importAssetText(text, key);
    return ['map'];
  }
  const env = await openJSON(text, key);
  return applyEnvelope(env);
}

export async function shareText(text, title = 'BŪRYS') {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (e) {
      if (e.name === 'AbortError') return 'cancel';
    }
  }
  await copyText(text);
  return 'copied';
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    return true;
  }
}

export async function shareFile(data, filename, type = 'application/octet-stream') {
  const file = new File([data], filename, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return 'shared';
    } catch (e) {
      if (e.name === 'AbortError') return 'cancel';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
  return 'downloaded';
}

// Automatinis atnaujinimas
export function startAutoSync() {
  if (!navigator.onLine) setState({ syncState: 'offline' });
  const tick = () => getState().pkg && fetchUpdate({ silent: true });
  window.addEventListener('online', tick);
  window.addEventListener('offline', () => setState({ syncState: 'offline' }));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && tick());
  setInterval(tick, 5 * 60 * 1000);
  setTimeout(tick, 800);
  // Automatinis skelbimas tiems, kas turi skelbimo raktą: po pakeitimo palaukia, kol nustosi redaguoti
  let timer = null;
  let lastU = 0;
  let failedAt = 0;
  subscribe(() => {
    const s = getState();
    if (!s.pkg || !s.gh.token || s.settings.autoPublish === false) return;
    const u = Math.max(0, ...Object.values(s.pkg.sections).map((x) => x.u || 0));
    if (u === lastU) return;
    lastU = u;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (!navigator.onLine || !unpublishedSections().length || Date.now() - failedAt < 5 * 60 * 1000) return;
      try {
        await publish();
      } catch {
        failedAt = Date.now();
      }
    }, 20000);
  });
  window.addEventListener('online', () => {
    const s = getState();
    if (s.gh.token && s.settings.autoPublish !== false && unpublishedSections().length) publish().catch(() => (failedAt = Date.now()));
  });
}

// ---- Prisijungimas kodu: užšifruotas raktas faile l/<KODAS>.json ----
export const loginPath = (code) => `l/${String(code).toUpperCase().replace(/[^A-Z0-9-]/g, '')}.json`;

export function loginRawUrl(code, owner, repo, branch = 'data') {
  if (!owner || !repo) return '';
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${loginPath(code)}`;
}

async function publishLogin({ owner, repo, branch }) {
  const s = getState();
  const L = s.login;
  if (!L || L.up || !L.code) return;
  const path = loginPath(L.code);
  const cur = await gh(`/repos/${owner}/${repo}/contents/${path}?ref=${branch}`);
  const sha = cur.ok ? (await cur.json()).sha : undefined;
  const body = L.off ? { v: 1, off: true } : { ...L.wrap, u: s.updateUrl || rawUrl({ owner, repo, branch }, s.pkg.id) };
  const put = await gh(`/repos/${owner}/${repo}/contents/${path}`, {
    method: 'PUT',
    body: JSON.stringify({ message: 'BŪRYS: prisijungimas', content: utf8ToB64(JSON.stringify(body)), branch, ...(sha ? { sha } : {}) })
  });
  if (!put.ok) throw new Error(`Nepavyko paskelbti prisijungimo (${put.status})`);
  setState({ login: { ...L, up: true } });
}

// Grąžina kvietimą { p, k, u } pagal kodą ir slaptažodį
export async function loginWithCode(code, pass, owner, repo) {
  const url = loginRawUrl(code, owner, repo);
  if (!url) throw new Error('Nežinomas repo – nurodyk savininką/repo');
  let res;
  try {
    res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
  } catch {
    throw new Error('Nėra interneto');
  }
  if (res.status === 404) throw new Error('Tokio būrio kodo nėra');
  if (!res.ok) throw new Error('Klaida ' + res.status);
  const w = await res.json();
  if (w.off) throw new Error('Prisijungimas kodu šiam būriui išjungtas');
  const k = await unwrapKeyWithPass(w, pass);
  return { p: w.p, k, u: w.u };
}

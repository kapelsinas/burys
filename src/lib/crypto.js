// AES-GCM su atsitiktiniu 256 bitų raktu. Raktas keliauja tik kvietimo nuorodos # dalyje
// (į serverį ji nesiunčiama), todėl paketas be rakto yra neįskaitomas.
import { gzipSync, gunzipSync, strToU8, strFromU8 } from 'fflate';

export function b64uEncode(bytes) {
  let s = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i += 0x8000) s += String.fromCharCode.apply(null, arr.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64uDecode(str) {
  const s = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function randomId(bytes = 6) {
  return b64uEncode(crypto.getRandomValues(new Uint8Array(bytes)));
}

export function newKey() {
  return b64uEncode(crypto.getRandomValues(new Uint8Array(32)));
}

async function importKey(keyB64u) {
  const raw = b64uDecode(keyB64u);
  if (raw.length !== 32) throw new Error('Neteisingas raktas');
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

// Grąžina kompaktišką tekstą: "B1." + base64url(iv + šifrogramos)
export async function sealJSON(obj, keyB64u) {
  const key = await importKey(keyB64u);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = gzipSync(strToU8(JSON.stringify(obj)), { level: 9 });
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  const out = new Uint8Array(iv.length + ct.length);
  out.set(iv, 0);
  out.set(ct, iv.length);
  return 'B1.' + b64uEncode(out);
}

export async function openJSON(sealed, keyB64u) {
  const txt = String(sealed).trim();
  if (!txt.startsWith('B1.')) throw new Error('Tai ne BŪRYS paketas');
  const data = b64uDecode(txt.slice(3));
  const key = await importKey(keyB64u);
  let plain;
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, key, data.subarray(12));
  } catch {
    throw new Error('Nepavyko iššifruoti – raktas netinka šiam būriui');
  }
  return JSON.parse(strFromU8(gunzipSync(new Uint8Array(plain))));
}

// Dvejetainiai failai (žemėlapių paveikslėliai): "B2." + base64url(iv + šifrogramos)
// Viduje: 4 baitai antraštės ilgis, antraštė (JSON), turinys
export async function sealBytes(header, bytes, keyB64u) {
  const key = await importKey(keyB64u);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const h = strToU8(JSON.stringify(header));
  const plain = new Uint8Array(4 + h.length + bytes.length);
  new DataView(plain.buffer).setUint32(0, h.length);
  plain.set(h, 4);
  plain.set(bytes, 4 + h.length);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv, 0);
  out.set(ct, 12);
  return 'B2.' + b64uEncode(out);
}

export async function openBytes(sealed, keyB64u) {
  const txt = String(sealed).trim();
  if (!txt.startsWith('B2.')) throw new Error('Tai ne BŪRYS failas');
  const data = b64uDecode(txt.slice(3));
  const key = await importKey(keyB64u);
  let plain;
  try {
    plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, key, data.subarray(12)));
  } catch {
    throw new Error('Nepavyko iššifruoti – raktas netinka šiam būriui');
  }
  const hl = new DataView(plain.buffer, plain.byteOffset).getUint32(0);
  const header = JSON.parse(strFromU8(plain.subarray(4, 4 + hl)));
  return { header, bytes: plain.slice(4 + hl) };
}

// ---- Prisijungimas būrio kodu ir slaptažodžiu ----
// Būrio raktas užšifruojamas raktu, gautu iš slaptažodžio (PBKDF2-SHA256, 600 000 kartų).
// Viešame repo guli tik šis užšifruotas raktas; be slaptažodžio jis nenaudingas.
const PBKDF2_IT = 600000;
const enc = new TextEncoder();
const normPass = (p) => String(p || '').normalize('NFC').trim();

async function passKey(pass, salt, it) {
  const base = await crypto.subtle.importKey('raw', enc.encode(normPass(pass)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function wrapKeyWithPass(keyB64u, pass, pkgId) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await passKey(pass, salt, PBKDF2_IT);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(pkgId) }, k, b64uDecode(keyB64u));
  return { v: 1, p: pkgId, it: PBKDF2_IT, salt: b64uEncode(salt), iv: b64uEncode(iv), ct: b64uEncode(new Uint8Array(ct)) };
}

export async function unwrapKeyWithPass(w, pass) {
  const k = await passKey(pass, b64uDecode(w.salt), w.it || PBKDF2_IT);
  try {
    const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64uDecode(w.iv), additionalData: enc.encode(w.p) }, k, b64uDecode(w.ct));
    return b64uEncode(new Uint8Array(raw));
  } catch {
    throw new Error('Neteisingas slaptažodis');
  }
}

// Žmogui patogus kodas: be panašių simbolių (0/O, 1/I/L)
export function loginCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint8Array(6));
  const c = Array.from(r, (x) => A[x % A.length]).join('');
  return c.slice(0, 3) + '-' + c.slice(3);
}

import { useEffect, useReducer } from 'preact/hooks';
import { get, set, del } from 'idb-keyval';

const KEY = 'burys:app:v1';

const initial = {
  ready: false,
  pkg: null, // iššifruotas būrio paketas
  key: null, // būrio raktas
  meId: null, // šio įrenginio nario id
  updateUrl: '', // iš kur parsisiųsti atnaujinimus
  gh: { owner: '', repo: '', branch: 'data', token: '' }, // skelbimui
  lastSync: 0, // kada paskutinį kartą sėkmingai parsiųsta / paskelbta
  lastPublished: 0, // kada paskutinį kartą paskelbta
  remoteU: {}, // sekcijų laikai, kokie yra internete
  sentU: {}, // sekcijų laikai, išsiųsti BV kodu
  assetsUp: {}, // žemėlapių paveikslėliai, jau įkelti į GitHub
  viewAs: null, // BV testavimui: žiūri kito kario akimis (nario id)
  login: null, // { code, wrap, up, off } – prisijungimas būrio kodu ir slaptažodžiu (tik BV)
  syncState: 'idle', // idle | syncing | ok | offline | error
  syncError: '',
  settings: { night: false },
  local: { casualties: [], checks: {}, readNotices: [], drafts: {}, phase: {} }
};

let state = { ...initial };
const subs = new Set();
let saveTimer = null;

export const getState = () => state;

export function setState(patch) {
  const p = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...p };
  subs.forEach((f) => f());
  scheduleSave();
}

export function updatePkg(fn) {
  setState((s) => ({ pkg: fn(s.pkg) }));
}

export function updateLocal(fn) {
  setState((s) => ({ local: fn(structuredClone(s.local)) }));
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 250);
}

async function save() {
  const { ready, syncState, syncError, ...persist } = state;
  if (!ready) return;
  try {
    await set(KEY, persist);
  } catch (e) {
    console.error('Nepavyko išsaugoti', e);
  }
}

export async function load() {
  try {
    const saved = await get(KEY);
    if (saved) state = { ...initial, ...saved, gh: { ...initial.gh, ...(saved.gh || {}) }, settings: { ...initial.settings, ...(saved.settings || {}) }, local: { ...initial.local, ...(saved.local || {}) } };
  } catch (e) {
    console.error(e);
  }
  state = { ...state, ready: true };
  subs.forEach((f) => f());
}

export async function wipeAll() {
  await del(KEY);
  state = { ...initial, ready: true };
  subs.forEach((f) => f());
}

export function useStore() {
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    subs.add(force);
    return () => subs.delete(force);
  }, []);
  return state;
}

export const flushSave = save;

export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

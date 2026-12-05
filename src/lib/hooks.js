import { useEffect, useState } from 'preact/hooks';
import { getState, setState, updatePkg } from './store.js';
import { memberById, canEdit, withSection } from './pkg.js';

export function useRoute() {
  const read = () => (location.hash.startsWith('#/') ? location.hash.slice(1) : '/');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const go = (path) => {
  location.hash = '#' + path;
};

export function meOf(s = getState()) {
  return s.pkg ? memberById(s.pkg, s.meId) : null;
}

export function can(sectionKey, s = getState()) {
  return canEdit(s.pkg, meOf(s), sectionKey);
}

// Patogus sekcijos atnaujinimas iš rodinių
export function editSection(key, fn) {
  const s = getState();
  updatePkg((pkg) => withSection(pkg, key, fn, s.meId));
}

export function setTheme(theme) {
  setState((s) => ({ settings: { ...s.settings, theme } }));
}

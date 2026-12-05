import { render } from 'preact';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import { App } from './app.jsx';
import { load } from './lib/store.js';
import { startAutoSync } from './lib/sync.js';

// Chromium naršyklės (Chrome, Brave, Edge, Samsung) leidžia pasiūlyti diegimą iš programos
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__bip = e;
  window.dispatchEvent(new Event('burys-install'));
});
window.addEventListener('appinstalled', () => {
  window.__bip = null;
  window.dispatchEvent(new Event('burys-install'));
});

// Užsklanda: rodoma bent trumpai, kad nemirgėtų, tada išnyksta
const t0 = performance.now();
function hideSplash() {
  const el = document.getElementById('splash');
  if (!el) return;
  const wait = Math.max(0, 900 - (performance.now() - t0));
  setTimeout(() => {
    el.classList.add('hide');
    setTimeout(() => el.remove(), 400);
  }, wait);
}

async function boot() {
  await load();
  render(<App />, document.getElementById('app'));
  requestAnimationFrame(hideSplash);
  startAutoSync();
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const { registerSW } = await import('virtual:pwa-register');
    registerSW({ immediate: true });
  }
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}

boot();

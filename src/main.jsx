import { render } from 'preact';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import { App } from './app.jsx';
import { load } from './lib/store.js';
import { startAutoSync } from './lib/sync.js';

async function boot() {
  await load();
  render(<App />, document.getElementById('app'));
  startAutoSync();
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const { registerSW } = await import('virtual:pwa-register');
    registerSW({ immediate: true });
  }
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}

boot();

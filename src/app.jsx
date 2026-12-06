import { useEffect, useState } from 'preact/hooks';
import { useStore } from './lib/store.js';
import { useRoute, meOf, viewAs } from './lib/hooks.js';
import { roleLabel } from './lib/pkg.js';
import { Icon, ToastHost } from './components/ui.jsx';
import { parseInvite, fetchUpdate } from './lib/sync.js';
import { Welcome, JoinView } from './views/Onboarding.jsx';
import { Home } from './views/Home.jsx';
import { MissionView, MissionEdit } from './views/Mission.jsx';
import { Eiga } from './views/Eiga.jsx';
import { Glossary } from './views/Glossary.jsx';
import { Setup } from './views/Setup.jsx';
import { NatoPage } from './components/Nato.jsx';
import { Cp } from './views/Cp.jsx';
import { Nearby } from './views/Nearby.jsx';
import { TermHost } from './components/Terms.jsx';
import { MapView } from './views/Map.jsx';
import { Reports } from './views/Reports.jsx';
import { More } from './views/More.jsx';
import { Roster } from './views/Roster.jsx';
import { Comms } from './views/Comms.jsx';
import { Inventory } from './views/Inventory.jsx';
import { Medic } from './views/Medic.jsx';
import { Notices } from './views/Notices.jsx';
import { Library } from './views/Library.jsx';
import { SyncView } from './views/Sync.jsx';
import { Settings } from './views/Settings.jsx';

function applyTheme(theme) {
  const t = theme || 'dark';
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem('burys:theme', t);
  } catch {}
  const color = t === 'day' ? '#f3f2ea' : t === 'night' ? '#000000' : '#11140f';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

const TABS = [
  { path: '/', label: 'Aš', icon: 'home' },
  { path: '/eiga', label: 'Eiga', icon: 'mission', also: '/misija' },
  { path: '/zemelapis', label: 'Žemėlapis', icon: 'map' },
  { path: '/raportai', label: 'Raportai', icon: 'report' },
  { path: '/daugiau', label: 'Daugiau', icon: 'more' }
];

function TabBar({ route }) {
  const active = (p) => (p === '/' ? route === '/' : route === p || route.startsWith(p + '/'));
  const on = (t) => active(t.path) || (t.also && active(t.also));
  const moreActive = !TABS.slice(0, 4).some(on);
  return (
    <nav class="tabbar">
      {TABS.map((t) => (
        <a href={'#' + t.path} class={(t.path === '/daugiau' ? moreActive : on(t)) ? 'on' : ''}>
          <Icon name={t.icon} />
          {t.label}
        </a>
      ))}
    </nav>
  );
}

export function SyncChip() {
  const s = useStore();
  const map = {
    syncing: ['dot info', 'Sinchronizuojama…'],
    ok: ['dot ok', 'Atnaujinta'],
    offline: ['dot warn', 'Be ryšio'],
    error: ['dot bad', 'Klaida'],
    unpublished: ['dot', 'Dar neskelbta'],
    idle: ['dot', s.updateUrl ? 'Laukia' : 'Tik lokaliai']
  };
  const [cls, txt] = map[s.syncState] || map.idle;
  const ago = s.lastSync ? Math.round((Date.now() - s.lastSync) / 60000) : null;
  return (
    <a href="#/sinchronizacija" class="chip" style="text-decoration:none" title={s.syncError || ''}>
      <span class={cls} />
      {txt}
      {ago !== null && s.syncState !== 'syncing' ? ` · ${ago < 1 ? 'ką tik' : ago < 60 ? ago + ' min.' : Math.round(ago / 60) + ' val.'}` : ''}
    </a>
  );
}

export function TopBar({ title, sub, back, right }) {
  return (
    <header class="topbar">
      {back && (
        <a class="icon-btn btn" href={'#' + back} aria-label="Atgal">
          <Icon name="back" />
        </a>
      )}
      <div class="title">
        <h1>{title}</h1>
        {sub && <small>{sub}</small>}
      </div>
      {right}
    </header>
  );
}

function ViewAsBar() {
  const s = useStore();
  const me = meOf(s);
  if (!s.viewAs || !me || me.id === s.meId) return null;
  return (
    <div class="viewas-bar">
      <span class="grow">
        Žiūri kaip: <b>{me.name}</b> · {roleLabel(me.role)}
      </span>
      <button class="btn-sm" onClick={() => viewAs(null)}>
        Grįžti į BV
      </button>
    </div>
  );
}

export function App() {
  const s = useStore();
  const route = useRoute();
  const [invite, setInvite] = useState(() => parseInvite(location.hash));

  useEffect(() => applyTheme(s.settings.theme), [s.settings.theme]);
  useEffect(() => {
    const on = () => {
      const inv = parseInvite(location.hash);
      if (inv) setInvite(inv);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  if (!s.ready) return null;

  if (invite) {
    return (
      <>
        <JoinView
          invite={invite}
          onDone={() => {
            setInvite(null);
            history.replaceState(null, '', location.pathname + location.search + '#/');
            fetchUpdate({ silent: true });
          }}
        />
        <ToastHost />
      </>
    );
  }

  if (!s.pkg) {
    return (
      <>
        <Welcome />
        <ToastHost />
      </>
    );
  }

  const me = meOf(s);
  const [, seg1, seg2] = route.split('/');
  let view;
  switch (seg1 || '') {
    case '':
      view = <Home me={me} />;
      break;
    case 'nato':
      view = <NatoPage />;
      break;
    case 'vadaviete':
      view = <Cp tab={seg2 || ''} />;
      break;
    case 'salia':
      view = <Nearby />;
      break;
    case 'pradzia':
      view = <Setup />;
      break;
    case 'zodynas':
      view = <Glossary />;
      break;
    case 'eiga':
      view = <Eiga me={me} src={seg2} />;
      break;
    case 'misija':
      view = seg2 === 'redaguoti' ? <MissionEdit me={me} /> : <MissionView me={me} />;
      break;
    case 'zemelapis':
      view = <MapView me={me} />;
      break;
    case 'raportai':
      view = <Reports me={me} type={seg2} />;
      break;
    case 'daugiau':
      view = <More me={me} />;
      break;
    case 'sudetis':
      view = <Roster me={me} focus={seg2} />;
      break;
    case 'rysiai':
      view = <Comms me={me} />;
      break;
    case 'inventorius':
      view = <Inventory me={me} />;
      break;
    case 'medikas':
      view = <Medic me={me} />;
      break;
    case 'pranesimai':
      view = <Notices me={me} />;
      break;
    case 'biblioteka':
      view = <Library me={me} doc={seg2 ? decodeURIComponent(seg2) : null} />;
      break;
    case 'sinchronizacija':
      view = <SyncView me={me} />;
      break;
    case 'nustatymai':
      view = <Settings me={me} />;
      break;
    default:
      view = <Home me={me} />;
  }

  return (
    <>
      {view}
      <ViewAsBar />
      <TabBar route={route} />
      <TermHost />
      <ToastHost />
    </>
  );
}

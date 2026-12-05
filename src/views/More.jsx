import { useStore } from '../lib/store.js';
import { TopBar, SyncChip } from '../app.jsx';
import { Icon } from '../components/ui.jsx';
import { roleLabel } from '../lib/pkg.js';
import { unpublishedSections } from '../lib/sync.js';

export function More({ me }) {
  const s = useStore();
  const notices = s.pkg.sections.notices.data || [];
  const unread = notices.filter((n) => !s.local.readNotices.includes(n.id)).length;
  const pending = unpublishedSections().length;
  const items = [
    { href: '#/sudetis', icon: 'users', label: 'Sudėtis ir kvietimai', sub: 'Skyriai, grandys, rolės' },
    { href: '#/rysiai', icon: 'radio', label: 'Ryšiai', sub: 'PACE, dažniai, slaptažodžiai, kodiniai žodžiai' },
    { href: '#/pranesimai', icon: 'bell', label: 'Pranešimai', sub: unread ? `${unread} nauji` : 'Vado pranešimai būriui' },
    { href: '#/inventorius', icon: 'box', label: 'Aprūpinimas', sub: 'Personalo statusas, šaudmenys, daiktai' },
    { href: '#/medikas', icon: 'med', label: 'Medikas', sub: 'Sužeistųjų kortelės, MEDEVAC' },
    { href: '#/biblioteka', icon: 'book', label: 'Biblioteka', sub: 'PVP, FCORD, raportai, taktika' },
    { href: '#/sinchronizacija', icon: 'sync', label: 'Sinchronizacija', sub: pending ? `Nepaskelbti pakeitimai: ${pending}` : 'Atnaujinimai, skelbimas, failai' },
    { href: '#/nustatymai', icon: 'gear', label: 'Nustatymai', sub: 'Tema, duomenys' }
  ];
  return (
    <>
      <TopBar title="Daugiau" sub={me ? `${me.name} · ${roleLabel(me.role)}` : ''} right={<SyncChip />} />
      <main class="page">
        <div class="list">
          {items.map((i) => (
            <a href={i.href}>
              <Icon name={i.icon} />
              <div class="grow">
                <div style="font-weight:700">{i.label}</div>
                <small>{i.sub}</small>
              </div>
              <span class="chev">
                <Icon name="chev" size={16} />
              </span>
            </a>
          ))}
        </div>
      </main>
    </>
  );
}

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
  const groups = [
    [
      'Būrys',
      [
        { href: '#/vadaviete', icon: 'flag', label: 'Vadavietė', sub: 'Kas lauke, žurnalas, budėjimas' },
        { href: '#/sudetis', icon: 'users', label: 'Sudėtis ir kvietimai' },
        { href: '#/rysiai', icon: 'radio', label: 'Ryšiai ir slaptažodžiai' },
        { href: '#/pranesimai', icon: 'bell', label: 'Pranešimai', sub: unread ? `${unread} nauji` : '' },
        { href: '#/inventorius', icon: 'box', label: 'Aprūpinimas' },
        { href: '#/medikas', icon: 'med', label: 'Medikas' }
      ]
    ],
    [
      'Žinios',
      [
        { href: '#/misija', icon: 'mission', label: 'Kovinis įsakymas' },
        { href: '#/nato', icon: 'radio', label: 'NATO abėcėlė', sub: 'Ir kaip kalbėti per radiją' },
        { href: '#/zodynas', icon: 'list', label: 'Žodynas', sub: 'Kas ką reiškia' },
        { href: '#/biblioteka', icon: 'book', label: 'Biblioteka' }
      ]
    ],
    [
      'Programa',
      [
        { href: '#/sinchronizacija', icon: 'sync', label: 'Sinchronizacija', sub: pending ? `Nepaskelbta: ${pending}` : '' },
        { href: '#/salia', icon: 'share', label: 'Keistis šalia', sub: 'Be interneto: QR, Bluetooth, AirDrop' },
        { href: '#/nustatymai', icon: 'gear', label: 'Nustatymai' }
      ]
    ]
  ];

  return (
    <>
      <TopBar title="Daugiau" sub={me ? `${me.name} · ${roleLabel(me.role)}` : ''} right={<SyncChip />} />
      <main class="page">
        {groups.map(([title, items]) => (
          <>
            <div class="section-title">{title}</div>
            <div class="list">
              {items.map((i) => (
                <a href={i.href}>
                  <Icon name={i.icon} />
                  <div class="grow">
                    <div style="font-weight:700">{i.label}</div>
                    {i.sub && <small>{i.sub}</small>}
                  </div>
                  <span class="chev">
                    <Icon name="chev" size={16} />
                  </span>
                </a>
              ))}
            </div>
          </>
        ))}
      </main>
    </>
  );
}

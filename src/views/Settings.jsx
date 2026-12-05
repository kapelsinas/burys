import { useEffect, useState } from 'preact/hooks';
import { useStore, setState, wipeAll, getState } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Seg, Icon, toast } from '../components/ui.jsx';
import { meOf, editSection } from '../lib/hooks.js';
import { members, roleLabel } from '../lib/pkg.js';
import { newKey } from '../lib/crypto.js';
import { InstallSteps, isStandalone } from '../components/Install.jsx';

export function Settings() {
  const s = useStore();
  const me = meOf(s);
  const isBV = me?.role === 'BV';
  const meta = s.pkg.sections.meta.data;
  const [usage, setUsage] = useState('');

  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setUsage(`${(e.usage / 1048576).toFixed(1)} MB`)).catch(() => {});
  }, []);

  return (
    <>
      <TopBar title="Nustatymai" back="/daugiau" />
      <main class="page stack">
        {!isStandalone() && (
          <Card title="Įdiegti programą">
            <InstallSteps />
          </Card>
        )}

        <Card title="Tema">
          <Seg
            value={s.settings.theme || 'dark'}
            onChange={(v) => setState({ settings: { ...s.settings, theme: v } })}
            options={[
              { value: 'dark', label: 'Tamsi' },
              { value: 'night', label: 'Naktinė (raudona)' },
              { value: 'day', label: 'Dienos' }
            ]}
          />
          <small style="display:block;margin-top:8px">Naktinė tema rodo tik raudoną – mažiau matosi iš toli ir nesugadina tamsos adaptacijos.</small>
        </Card>

        {isBV && (
          <Card title="Būrys">
            <div class="stack">
              <Field label="Pavadinimas" value={meta.name} onInput={(v) => editSection('meta', (d) => ({ ...d, name: v }))} />
              <Field label="Pastaba visiems" multiline rows={2} value={meta.note} onInput={(v) => editSection('meta', (d) => ({ ...d, note: v }))} />
            </div>
          </Card>
        )}

        <Card title="Šis telefonas">
          <dl class="kv">
            <dt>Aš esu</dt>
            <dd>{me ? `${me.name} – ${roleLabel(me.role)}` : '–'}</dd>
            <dt>Užimta vietos</dt>
            <dd>{usage || '–'}</dd>
            <dt>Būrio ID</dt>
            <dd class="mono">{s.pkg.id}</dd>
          </dl>
          {isBV && (
            <details style="margin-top:10px">
              <summary class="muted" style="cursor:pointer">Testavimui: žiūrėti kito nario akimis</summary>
              <select style="margin-top:8px" value={s.meId} onChange={(e) => setState({ meId: e.currentTarget.value })}>
                {members(s.pkg).map((m) => (
                  <option value={m.id}>
                    {m.name} – {roleLabel(m.role)}
                  </option>
                ))}
              </select>
              <small>Grįžk pasirinkęs save. Redagavimo teisės keičiasi pagal pasirinktą rolę.</small>
            </details>
          )}
        </Card>

        {isBV && (
          <Card title="Saugumas" class="danger">
            <p style="font-size:14px">
              Jei kvietimo nuoroda pateko ne tiems žmonėms – sukurk naują raktą. Po to visiems reikės išsiųsti naujus kvietimus ir paskelbti paketą iš naujo.
            </p>
            <button
              class="btn-danger btn-sm"
              onClick={() => {
                if (!confirm('Sukurti naują raktą? Seni kvietimai nustos veikti.')) return;
                setState({ key: newKey(), remoteU: {}, sentU: {}, assetsUp: {} });
                toast('Naujas raktas sukurtas – išsiųsk naujus kvietimus ir paskelbk');
              }}
            >
              <Icon name="key" size={16} /> Naujas būrio raktas
            </button>
          </Card>
        )}

        <Card title="Ištrinti duomenis" class="danger">
          <p style="font-size:14px">Ištrina būrį, rolę, raportų juodraščius ir sužeistųjų įrašus iš šio telefono. Programėlė lieka.</p>
          <button
            class="btn-danger"
            onClick={async () => {
              if (!confirm('Ištrinti visus BŪRYS duomenis šiame telefone?')) return;
              if (isBV && !confirm('Tu esi BV. Jei paketas nepaskelbtas ir neišsaugotas failu, jis bus prarastas. Tęsti?')) return;
              await wipeAll();
              location.hash = '#/';
            }}
          >
            <Icon name="trash" /> Ištrinti viską
          </button>
        </Card>

        <p class="muted center" style="font-size:12px">
          BŪRYS v{__APP_VERSION__} · mokymams · duomenys šifruojami AES-256-GCM
        </p>
      </main>
    </>
  );
}

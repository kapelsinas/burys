import { useEffect, useState } from 'preact/hooks';
import { useStore, setState, wipeAll, getState } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Seg, Icon, toast } from '../components/ui.jsx';
import { meOf, realMeOf, viewAs, editSection } from '../lib/hooks.js';
import { members, roleLabel } from '../lib/pkg.js';
import { newKey, wrapKeyWithPass, loginCode } from '../lib/crypto.js';
import { QR } from '../components/ui.jsx';
import { inviteLink, shareText, copyText } from '../lib/sync.js';
import { InstallSteps, isStandalone } from '../components/Install.jsx';

function OtherDevice({ s, me, isBV }) {
  const [show, setShow] = useState(false);
  const code = s.pkg.sections.meta.data.loginCode;
  const link = inviteLink({ memberId: s.meId, withToken: isBV });
  return (
    <Card title="Kitas įrenginys">
      <div class="stack">
        <small>Kitame telefone ar planšetėje būsi tas pats {me?.name}. Kiekvienas įrenginys savo užrašus (juodraščius, rinkinius) laiko atskirai.</small>
        {!show ? (
          <button onClick={() => setShow(true)}>
            <Icon name="qr" /> Rodyti mano prisijungimo QR
          </button>
        ) : (
          <>
            <QR text={link} />
            <div class="btn-row">
              <button class="btn-sm" onClick={async () => (await shareText(link, 'BŪRYS prisijungimas')) === 'copied' && toast('Nukopijuota')}>
                <Icon name="share" size={14} /> Siųsti sau
              </button>
              <button class="btn-sm" onClick={async () => (await copyText(link), toast('Nukopijuota'))}>
                <Icon name="copy" size={14} /> Kopijuoti
              </button>
            </div>
            <small>QR yra tavo asmeninis raktas{isBV && s.gh.token ? ' su skelbimo teise' : ''} – nerodyk kitiems.</small>
          </>
        )}
        {code && (
          <div class="banner">
            Be šio telefono: kitame įrenginyje „Prisijungti kodu“ – būrio kodas <b class="mono">{code}</b> ir slaptažodis (jį žino BV).
          </div>
        )}
      </div>
    </Card>
  );
}

function CodeLogin({ s }) {
  const meta = s.pkg.sections.meta.data;
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [busy, setBusy] = useState(false);
  const L = s.login;
  const on = L && !L.off && meta.loginCode;
  const save = async () => {
    if (p1.length < 8) return toast('Slaptažodis – bent 8 simboliai (geriau frazė)');
    if (p1 !== p2) return toast('Slaptažodžiai nesutampa');
    setBusy(true);
    try {
      const code = meta.loginCode || loginCode();
      const wrap = await wrapKeyWithPass(getState().key, p1, s.pkg.id);
      if (!meta.loginCode) editSection('meta', (d) => ({ ...d, loginCode: code }));
      setState({ login: { code, wrap, up: false } });
      setP1('');
      setP2('');
      toast('Nustatyta – paskelbk, kad veiktų');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Prisijungimas kodu">
      <div class="stack">
        <small>Kariai galės prisijungti bet kuriame įrenginyje įvedę būrio kodą ir slaptažodį – be kvietimo nuorodos.</small>
        {on && (
          <div class="row between">
            <div>
              <div class="kicker">Būrio kodas</div>
              <div class="big mono">{meta.loginCode}</div>
            </div>
            <span class={`chip ${L.up ? 'ok' : 'warn'}`}>{L.up ? 'Paskelbta' : 'Laukia paskelbimo'}</span>
          </div>
        )}
        <Field label={on ? 'Naujas slaptažodis' : 'Slaptažodis'} type="password" value={p1} onInput={setP1} placeholder="pvz. trys žodžiai frazė" />
        <Field label="Pakartok" type="password" value={p2} onInput={setP2} />
        <button class="btn-primary" disabled={busy} onClick={save}>
          {busy ? 'Šifruojama…' : on ? 'Pakeisti slaptažodį' : 'Įjungti'}
        </button>
        {on && (
          <button
            class="btn-sm btn-ghost"
            onClick={() => {
              if (!confirm('Išjungti prisijungimą kodu?')) return;
              setState({ login: { code: meta.loginCode, off: true, up: false } });
            }}
          >
            Išjungti
          </button>
        )}
        <small>Kas žino kodą ir slaptažodį – mato būrio duomenis. Rinkis ilgą frazę, sakyk ją žodžiu.</small>
      </div>
    </Card>
  );
}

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

        <OtherDevice s={s} me={me} isBV={isBV} />

        {isBV && <CodeLogin s={s} />}

        <Card title="Šis telefonas">
          <dl class="kv">
            <dt>Aš esu</dt>
            <dd>{me ? `${me.name} – ${roleLabel(me.role)}` : '–'}</dd>
            <dt>Užimta vietos</dt>
            <dd>{usage || '–'}</dd>
            <dt>Būrio ID</dt>
            <dd class="mono">{s.pkg.id}</dd>
          </dl>
          {realMeOf(s)?.role === 'BV' && (
            <div class="stack tight" style="margin-top:10px">
              <div class="kicker">Testavimui: žiūrėti kario akimis</div>
              <select aria-label="Žiūrėti kaip" value={s.viewAs || ''} onChange={(e) => viewAs(e.currentTarget.value)}>
                <option value="">– aš (BV) –</option>
                {members(s.pkg)
                  .filter((m) => m.id !== s.meId)
                  .map((m) => (
                    <option value={m.id}>
                      {m.name} – {roleLabel(m.role)}
                    </option>
                  ))}
              </select>
              <small>Programa rodoma taip, kaip ją mato tas karys (jo užduotys, teisės). Grįžti – mygtukas apačioje.</small>
            </div>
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
                setState({ key: newKey(), remoteU: {}, sentU: {}, assetsUp: {}, login: s.login ? { code: s.login.code, off: true, up: false } : null });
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

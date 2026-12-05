// Programos diegimas į pradžios ekraną: mygtukas Chromium naršyklėse, instrukcijos kitur
import { useEffect, useState } from 'preact/hooks';
import { useStore, setState } from '../lib/store.js';
import { Sheet, Icon } from './ui.jsx';

export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

function platform() {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return { ios, android: /Android/.test(ua), brave: !!navigator.brave, samsung: /SamsungBrowser/.test(ua), firefox: /Firefox|FxiOS/.test(ua) };
}

function useBip() {
  const [bip, setBip] = useState(() => window.__bip || null);
  useEffect(() => {
    const on = () => setBip(window.__bip || null);
    window.addEventListener('burys-install', on);
    return () => window.removeEventListener('burys-install', on);
  }, []);
  return bip;
}

export function InstallSteps() {
  const p = platform();
  const bip = useBip();
  if (bip)
    return (
      <button class="btn-primary btn-block" onClick={async () => (bip.prompt(), await bip.userChoice, (window.__bip = null), window.dispatchEvent(new Event('burys-install')))}>
        <Icon name="download" /> Įdiegti programą
      </button>
    );
  if (p.ios)
    return (
      <div class="stack tight">
        <ol class="steps-list">
          <li>Atidaryk šį adresą <b>Safari</b> naršyklėje.</li>
          <li>
            Apačioje <b>Bendrinti</b> (kvadratas su rodykle) → <b>„Į pradžios ekraną“</b> → <b>Pridėti</b>.
          </li>
          <li>Paleisk BŪRYS iš pradžios ekrano.</li>
        </ol>
        <div class="banner warn">
          iPhone įdiegta programa turi <b>atskirą atmintį</b> nuo naršyklės. Įdiegęs atsidaryk programą ir ten įklijuok kvietimo nuorodą (arba BV – sukurk būrį ten).
        </div>
        {p.brave && <small>Brave iPhone'e ne visada siūlo „Į pradžios ekraną“ – tada naudok Safari.</small>}
      </div>
    );
  if (p.android)
    return (
      <ol class="steps-list">
        <li>
          Naršyklės meniu <b>⋮</b> (Brave – apačioje arba viršuje dešinėje).
        </li>
        <li>
          <b>„Įdiegti programą“</b> / <b>„Install app“</b> arba <b>„Pridėti prie pradžios ekrano“</b>.
        </li>
        <li>Jei punkto nėra – perkrauk puslapį su internetu ir palauk kelias sekundes.</li>
      </ol>
    );
  return <small>Kompiuteryje: adreso juostoje – diegimo ikona (⊕), arba naršyklės meniu → „Įdiegti BŪRYS“.</small>;
}

// Vienos eilutės priminimas pradžios ekrane (tik naršyklėje, ne įdiegtoje programoje)
export function InstallHint() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  if (isStandalone() || s.settings.installHidden) return null;
  return (
    <>
      <div class="hint-row">
        <Icon name="download" size={18} />
        <button class="link grow" onClick={() => setOpen(true)}>
          Įdiek programą į pradžios ekraną
        </button>
        <button class="icon-btn sm" aria-label="Paslėpti" onClick={() => setState({ settings: { ...s.settings, installHidden: true } })}>
          <Icon name="x" size={16} />
        </button>
      </div>
      {open && (
        <Sheet title="Įdiegti programą" onClose={() => setOpen(false)}>
          <InstallSteps />
        </Sheet>
      )}
    </>
  );
}

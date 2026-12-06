import { useState } from 'preact/hooks';
import { Sheet, Seg } from './ui.jsx';
import { TopBar } from '../app.jsx';
import { NATO, DIGITS, spellReport, PROWORDS } from '../lib/nato.js';

export function NatoTable() {
  return (
    <div class="nato">
      {[...NATO, ...DIGITS].map(([k, w, say]) => (
        <div class="nato-i">
          <b class="mono">{k}</b>
          <span>{w}</span>
          <small>{say}</small>
        </div>
      ))}
    </div>
  );
}

// Radijo procedūra: kvietimo tvarka, pavyzdys, procedūriniai žodžiai
export function RadioGuide() {
  return (
    <div class="stack">
      <div class="card">
        <div class="kicker" style="margin-bottom:6px">Kvietimo tvarka</div>
        <ol class="radio-steps">
          <li>
            <b>Kam</b> – kviečiamo šaukinys
          </li>
          <li>
            <b>Čia</b> + tavo šaukinys
          </li>
          <li>
            <b>Tekstas</b>
          </li>
          <li>
            <b>Priimk</b> – lauki atsakymo, arba <b>Baigiau</b> – pokalbis baigtas
          </li>
        </ol>
        <small>„Priimk“ ir „Baigiau“ kartu nesakomi. Pokalbį baigia pradėjusysis arba aukštesnė stotis.</small>
      </div>
      <div class="card">
        <div class="kicker" style="margin-bottom:6px">Pavyzdys</div>
        <div class="output">{`Tu: „A1, čia B2, priimk.“
A1: „B2, čia A1, priimk.“
Tu: „A1, čia B2, užėmėme poziciją, priimk.“
A1: „Čia A1, supratau, baigiau.“`}</div>
      </div>
      <div>
        <div class="kicker" style="margin-bottom:6px">Procedūriniai žodžiai</div>
        <div class="list">
          {PROWORDS.map(([w, en, d]) => (
            <div class="gl">
              <div class="gl-t mono">{w}</div>
              <div>
                <div>{d}</div>
                <small>{en}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
      <small>Skaičiai ir kodai tariami NATO abėcėle. Kalbėk trumpai, tekstą pasiruošk iš anksto; paspaudęs mygtuką palauk sekundę ir tik tada kalbėk. Jei jūsų dalinyje vartojami kiti žodžiai – vadovaukis instruktoriumi.</small>
    </div>
  );
}

// Iš paruošto teksto: kaip ištarti per radiją + visa abėcėlė
export function NatoSheet({ text, onClose }) {
  const [tab, setTab] = useState(text ? 'say' : 'abc');
  return (
    <Sheet title="NATO abėcėlė" onClose={onClose}>
      <div class="stack">
        <Seg value={tab} onChange={setTab} options={[...(text ? [{ value: 'say', label: 'Kaip ištarti' }] : []), { value: 'abc', label: 'Abėcėlė' }, { value: 'proc', label: 'Procedūra' }]} />
        {tab === 'proc' ? (
          <RadioGuide />
        ) : tab === 'say' && text ? (
          <>
            <small>Kodai, šaukiniai ir koordinatės – raidė po raidės. Skaičiai tariami po vieną.</small>
            <div class="output">{spellReport(text)}</div>
          </>
        ) : (
          <NatoTable />
        )}
      </div>
    </Sheet>
  );
}

// Atskiras puslapis (Daugiau → NATO abėcėlė)
export function NatoPage() {
  const [tab, setTab] = useState('abc');
  return (
    <>
      <TopBar title="NATO abėcėlė" sub="Ir radijo procedūra" back="/daugiau" />
      <main class="page stack">
        <Seg value={tab} onChange={setTab} options={[{ value: 'abc', label: 'Abėcėlė' }, { value: 'proc', label: 'Radijo procedūra' }]} />
        {tab === 'abc' ? <NatoTable /> : <RadioGuide />}
      </main>
    </>
  );
}

import { useState } from 'preact/hooks';
import { Sheet, Seg } from './ui.jsx';
import { NATO, DIGITS, spellReport } from '../lib/nato.js';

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

// Iš paruošto teksto: kaip ištarti per radiją + visa abėcėlė
export function NatoSheet({ text, onClose }) {
  const [tab, setTab] = useState(text ? 'say' : 'abc');
  return (
    <Sheet title="NATO abėcėlė" onClose={onClose}>
      <div class="stack">
        {text && <Seg value={tab} onChange={setTab} options={[{ value: 'say', label: 'Kaip ištarti' }, { value: 'abc', label: 'Abėcėlė' }]} />}
        {tab === 'say' && text ? (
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

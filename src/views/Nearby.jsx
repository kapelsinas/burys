// Keitimasis šalia be interneto: animuotas QR (iPhone ↔ Android) arba failas per Bluetooth / Quick Share / AirDrop.
// Kiekviena paketo dalis turi laiką – abu telefonai pasilieka naujesnę.
import { useEffect, useRef, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import { useStore, getState } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Icon, Scanner, toast } from '../components/ui.jsx';
import { exportPackageText, importSealed, shareFile, applyEnvelope, sectionStamps } from '../lib/sync.js';
import { openJSON, sealJSON } from '../lib/crypto.js';
import { sectionLabel } from '../lib/pkg.js';
import { randomId } from '../lib/crypto.js';
import { toDTG } from '../lib/geo.js';

const CHUNK = 650;

export function frames(text) {
  const id = randomId(3);
  const n = Math.ceil(text.length / CHUNK);
  return Array.from({ length: n }, (_, i) => `BQ1:${id}:${i}:${n}:${text.slice(i * CHUNK, (i + 1) * CHUNK)}`);
}

function AnimatedQR({ list }) {
  const ref = useRef();
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 280);
    return () => clearInterval(t);
  }, [list]);
  useEffect(() => {
    QRCode.toCanvas(ref.current, list[i], { errorCorrectionLevel: 'L', margin: 1, width: 640 });
  }, [i, list]);
  return (
    <div>
      <div class="qr-box">
        <canvas ref={ref} class="qr" />
      </div>
      <div class="progress" style="margin-top:8px">
        <div style={{ width: `${((i + 1) / list.length) * 100}%`, transition: 'none' }} />
      </div>
      <small>
        Kadras {i + 1} / {list.length} – laikyk telefoną ramiai, kitas skenuoja.
      </small>
    </div>
  );
}

export function Nearby() {
  const s = useStore();
  const [qr, setQr] = useState(null);
  const [scan, setScan] = useState(false);
  const [got, setGot] = useState({ id: null, n: 0, parts: {} });
  const [last, setLast] = useState(null);
  const [back, setBack] = useState(null); // dalys, kurios pas mane naujesnės už kito telefono
  const gotRef = useRef(got);
  gotRef.current = got;

  // Gavus: įsiliejame, tada žiūrime, ar pas mus yra naujesnių dalių – jei taip, iškart rodome QR atgal
  const receive = async (text) => {
    const st = getState();
    const env = await openJSON(text.trim(), st.key);
    const peer = env.kind === 'pkg' ? sectionStamps(env.pkg) : env.stamps || null;
    const changed = applyEnvelope(env);
    done(changed);
    if (!peer) return;
    const mine = getState().pkg.sections;
    const newer = Object.keys(mine).filter((k) => (mine[k].u || 0) > (peer[k] || 0));
    setBack(newer);
    if (newer.length) {
      const sections = Object.fromEntries(newer.map((k) => [k, mine[k]]));
      setQr(frames(await sealJSON({ kind: 'upd', pkgId: getState().pkg.id, sections, stamps: sectionStamps(getState().pkg) }, getState().key)));
    }
  };

  const done = (changed) => {
    setLast({ at: Date.now(), changed });
    toast(changed.length ? `Atnaujinta: ${changed.length} dal.` : 'Tavo versija jau naujausia');
  };

  const onFrame = (txt) => {
    const m = /^BQ1:([^:]+):(\d+):(\d+):(.*)$/s.exec(txt);
    if (!m) return false;
    const [, id, i, n, part] = m;
    const g = gotRef.current;
    const cur = g.id === id ? g : { id, n: +n, parts: {} };
    if (cur.parts[i]) return false;
    const next = { ...cur, parts: { ...cur.parts, [i]: part } };
    gotRef.current = next;
    setGot(next);
    if (Object.keys(next.parts).length === next.n) {
      const text = Array.from({ length: next.n }, (_, k) => next.parts[k]).join('');
      setTimeout(async () => {
        setScan(false);
        try {
          await receive(text);
        } catch (e) {
          toast(e.message);
        }
        setGot({ id: null, n: 0, parts: {} });
      }, 0);
      return true;
    }
    return false;
  };

  const fileName = () => `${s.pkg.sections.meta.data.name.replace(/[^\wąčęėįšųūž]+/gi, '_')}_${toDTG(new Date()).replace(/\s/g, '')}.burys`;

  return (
    <>
      <TopBar title="Keistis šalia" sub="Be interneto" back="/sinchronizacija" />
      <main class="page stack">
        <small>Vienas rodo QR, kitas skenuoja. Jei skenavusiojo telefone kas nors naujesnio – jo QR atsiranda pats, ir pirmasis nuskenuoja atgal. Lieka naujausia kiekvienos dalies versija.</small>

        <Card title="Per QR" kicker="Veikia tarp iPhone ir Android">
          {qr ? (
            <div class="stack">
              {back?.length > 0 && (
                <div class="banner warn">
                  Tavo telefone naujesnė: {back.map((k) => sectionLabel(getState().pkg, k)).join(', ')}. Tegul kitas dabar nuskenuoja šį QR.
                </div>
              )}
              <AnimatedQR list={qr} />
              <button onClick={() => (setQr(null), setBack(null))}>Baigti rodyti</button>
            </div>
          ) : (
            <div class="btn-row">
              <button class="btn-primary" onClick={async () => setQr(frames(await exportPackageText()))}>
                <Icon name="qr" /> Rodyti mano QR
              </button>
              <button onClick={() => (setGot({ id: null, n: 0, parts: {} }), setScan(true))}>
                <Icon name="scan" /> Skenuoti
              </button>
            </div>
          )}
        </Card>

        <Card title="Per Bluetooth / Quick Share / AirDrop" kicker="Failu">
          <div class="btn-row">
            <button class="btn-primary" onClick={async () => shareFile(await exportPackageText(), fileName())}>
              <Icon name="share" /> Siųsti failą
            </button>
            <label class="btn">
              <Icon name="upload" /> Gauti failą
              <input
                type="file"
                class="hide"
                onChange={async (e) => {
                  const f = e.currentTarget.files?.[0];
                  e.currentTarget.value = '';
                  if (!f) return;
                  try {
                    await receive(await f.text());
                  } catch (err) {
                    toast(err.message);
                  }
                }}
              />
            </label>
          </div>
          <small style="display:block;margin-top:8px">Android: „Bendrinti“ → Quick Share arba Bluetooth. iPhone: AirDrop. Gavęs – „Gauti failą“ ir pasirink jį iš atsisiuntimų.</small>
        </Card>

        {last && back && !back.length && (
          <div class="banner ok">Abu telefonai turi tą pačią naujausią versiją – apsikeitimas baigtas.</div>
        )}
        {last && (
          <div class="banner">
            <b>Gauta {toDTG(new Date(last.at)).slice(0, 8)}.</b>{' '}
            {last.changed.length ? `Atnaujinta: ${last.changed.map((k) => sectionLabel(getState().pkg, k)).join(', ')}.` : 'Viskas jau buvo naujausia.'}
          </div>
        )}
      </main>
      {scan && (
        <Scanner continuous title="Skenuoti kito telefono QR" onResult={onFrame} onClose={() => setScan(false)}>
          <div class="progress" style="margin-top:10px">
            <div style={{ width: got.n ? `${(Object.keys(got.parts).length / got.n) * 100}%` : '0%' }} />
          </div>
          <small>{got.n ? `Gauta ${Object.keys(got.parts).length} iš ${got.n}` : 'Nukreipk kamerą į kito telefono QR'}</small>
        </Scanner>
      )}
    </>
  );
}

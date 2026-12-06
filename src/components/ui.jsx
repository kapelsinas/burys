import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import QRCode from 'qrcode';
import jsQR from 'jsqr';

// ---------- ikonos ----------
const P = {
  home: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  mission: 'M4 4h16v4H4zM4 10h10v4H4zM4 16h13v4H4z',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zm0 0v14m6-12v14',
  report: 'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h8',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  back: 'M15 18l-6-6 6-6',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  share: 'M12 3v12M7 8l5-5 5 5M5 14v6h14v-6',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2',
  scan: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 12h10',
  sync: 'M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4',
  gps: 'M12 2v3M12 19v3M2 12h3M19 12h3M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5',
  moon: 'M20 15A8 8 0 0 1 9 4a8 8 0 1 0 11 11z',
  sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  check: 'M5 12l5 5L20 7',
  x: 'M6 6l12 12M18 6 6 18',
  chev: 'M9 6l6 6-6 6',
  users: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 19v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  radio: 'M4 9h16v11H4zM8 9 16 3M8 14h.01M12 14h6M12 17h6',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  med: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
  book: 'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-5a3 3 0 0 0-3 3',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  key: 'M15 7a4 4 0 1 1-3.5 6L4 20.5V17h3v-2h2l2.5-2.5A4 4 0 0 1 15 7zM16 9h.01',
  upload: 'M12 15V3M7 8l5-5 5 5M4 17v4h16v-4',
  download: 'M12 3v12M7 10l5 5 5-5M4 17v4h16v-4',
  target: 'M12 2v4M12 18v4M2 12h4M18 12h4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  flag: 'M5 21V4M5 4h12l-2.5 4L17 12H5',
  move: 'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  rotate: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  pin: 'M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10zM12 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'
};

export function Icon({ name, size }) {
  return (
    <svg viewBox="0 0 24 24" width={size || 22} height={size || 22} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={P[name] || P.more} />
    </svg>
  );
}

// ---------- pagrindiniai ----------
export function Card({ title, kicker, action, children, class: cls = '', ...rest }) {
  return (
    <section class={`card ${cls}`} {...rest}>
      {(title || action || kicker) && (
        <div class="card-h">
          <div class="grow">
            {kicker && <div class="kicker">{kicker}</div>}
            {title && <h2>{title}</h2>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, hint, value, onInput, multiline, rows, type = 'text', placeholder, mono, ...rest }) {
  const props = {
    value: value ?? '',
    placeholder,
    class: mono ? 'mono' : '',
    onInput: (e) => onInput && onInput(e.currentTarget.value),
    ...rest
  };
  return (
    <label class="field">
      {label}
      {multiline ? <textarea rows={rows || 3} {...props} /> : <input type={type} {...props} />}
      {hint && <span class="hint">{hint}</span>}
    </label>
  );
}

export function Select({ label, value, onChange, options, hint }) {
  return (
    <label class="field">
      {label}
      <select value={value ?? ''} onChange={(e) => onChange(e.currentTarget.value)}>
        {options.map((o) => (
          <option value={o.value}>{o.label}</option>
        ))}
      </select>
      {hint && <span class="hint">{hint}</span>}
    </label>
  );
}

export function Seg({ value, options, onChange }) {
  return (
    <div class="seg">
      {options.map((o) => (
        <button type="button" class={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Sheet({ title, onClose, children, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, []);
  return createPortal(
    <div class="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div class="sheet" style={wide ? { maxWidth: '900px' } : null} role="dialog" aria-label={title}>
        <div class="sheet-h">
          <h2>{title}</h2>
          <button class="icon-btn" onClick={onClose} aria-label="Uždaryti">
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

let toastSet = null;
export function toast(msg) {
  toastSet && toastSet(msg);
}
export function ToastHost() {
  const [msg, setMsg] = useState('');
  useEffect(() => {
    toastSet = (m) => {
      setMsg(m);
      clearTimeout(toastSet._t);
      toastSet._t = setTimeout(() => setMsg(''), 2600);
    };
  }, []);
  return msg ? <div class="toast" role="status">{msg}</div> : null;
}

export function Collapse({ title, sub, open: initial, children, right }) {
  const [open, setOpen] = useState(!!initial);
  return (
    <div class="card tight">
      <button class="li" style="display:flex;width:100%;background:none;border:0;padding:0;min-height:36px;color:inherit;text-align:left" onClick={() => setOpen(!open)}>
        <div class="grow">
          <div style="font-weight:700">{title}</div>
          {sub && <small>{sub}</small>}
        </div>
        {right}
        <span style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .15s', color: 'var(--muted)' }}>
          <Icon name="chev" size={18} />
        </span>
      </button>
      {open && <div style="margin-top:10px">{children}</div>}
    </div>
  );
}

export function Empty({ children }) {
  return <div class="banner center muted">{children}</div>;
}

// ---------- QR ----------
export function QR({ text }) {
  const ref = useRef();
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!ref.current) return;
    QRCode.toCanvas(ref.current, text, { errorCorrectionLevel: text.length > 900 ? 'L' : 'M', margin: 1, width: 640 }, (e) => setErr(e ? 'Per daug duomenų vienam QR kodui – naudokite nuorodą arba failą.' : ''));
  }, [text]);
  return (
    <div>
      <div class="qr-box">
        <canvas ref={ref} class="qr" />
      </div>
      {err && <div class="banner warn" style="margin-top:8px">{err}</div>}
    </div>
  );
}

// continuous – neskenuoti vieno karto: onResult kviečiamas kiekvienam kadrui, kol grąžins true
export function Scanner({ onResult, onClose, continuous = false, title = 'Skenuoti QR', children }) {
  const video = useRef();
  const [err, setErr] = useState('');
  const cb = useRef(onResult);
  cb.current = onResult;
  useEffect(() => {
    let stream;
    let stop = false;
    let detector = null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        video.current.srcObject = stream;
        await video.current.play();
        if ('BarcodeDetector' in window) {
          try {
            detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          } catch {}
        }
        const loop = async () => {
          if (stop) return;
          const v = video.current;
          if (v && v.readyState >= 2) {
            let found = null;
            if (detector) {
              try {
                const r = await detector.detect(v);
                if (r[0]) found = r[0].rawValue;
              } catch {}
            }
            if (!found) {
              const w = Math.min(640, v.videoWidth);
              const h = Math.round((v.videoHeight / v.videoWidth) * w);
              canvas.width = w;
              canvas.height = h;
              ctx.drawImage(v, 0, 0, w, h);
              const img = ctx.getImageData(0, 0, w, h);
              const code = jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
              if (code) found = code.data;
            }
            if (found) {
              const done = cb.current(found);
              if (!continuous || done) {
                stop = true;
                return;
              }
            }
          }
          setTimeout(loop, continuous ? 90 : 180);
        };
        loop();
      } catch (e) {
        setErr('Kamera nepasiekiama: ' + (e.message || e.name));
      }
    })();
    return () => {
      stop = true;
      stream && stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  return (
    <Sheet title={title} onClose={onClose}>
      {err ? (
        <div class="banner bad">{err}</div>
      ) : (
        <div class="scanner">
          <video ref={video} playsInline muted />
          <div class="frame" />
        </div>
      )}
      {children}
    </Sheet>
  );
}

// ---------- kiti ----------
export function Stepper({ value, onChange, step = 1, min = 0 }) {
  const v = Number(value) || 0;
  return (
    <span class="stepper">
      <button type="button" onClick={() => onChange(Math.max(min, v - step))} aria-label="Mažinti">−</button>
      <input inputMode="numeric" value={v} onInput={(e) => onChange(Math.max(min, parseInt(e.currentTarget.value || '0', 10) || 0))} />
      <button type="button" onClick={() => onChange(v + step)} aria-label="Didinti">+</button>
    </span>
  );
}

export function ListEditor({ items, onChange, render, newItem, addLabel = 'Pridėti' }) {
  return (
    <div class="stack tight">
      {items.map((it, i) => (
        <div class="card tight" key={it.id || i}>
          <div class="row top">
            <div class="grow stack tight">{render(it, (patch) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x))), i)}</div>
            <button class="icon-btn" aria-label="Pašalinti" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              <Icon name="trash" size={18} />
            </button>
          </div>
        </div>
      ))}
      <button class="btn-sm" onClick={() => onChange([...items, newItem()])}>
        <Icon name="plus" size={16} /> {addLabel}
      </button>
    </div>
  );
}

export function useNow(intervalMs = 15000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

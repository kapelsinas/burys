// Nuotraukos iš paketo (pvz. vaizdinis slaptažodis): rodymas, padidinimas, fotografavimas
import { useEffect, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { getAsset, putAsset, prepareImage, onAssetsChanged } from '../lib/assets.js';
import { randomId } from '../lib/crypto.js';
import { Icon, toast } from './ui.jsx';

function useAssetUrl(id) {
  const [url, setUrl] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => onAssetsChanged(() => setTick((x) => x + 1)), []);
  useEffect(() => {
    let u = null;
    let alive = true;
    if (!id) return setUrl(null);
    getAsset(id).then((b) => {
      if (!alive || !b) return;
      u = URL.createObjectURL(b);
      setUrl(u);
    });
    return () => {
      alive = false;
      if (u) setTimeout(() => URL.revokeObjectURL(u), 500);
    };
  }, [id, tick]);
  return url;
}

export function PhotoThumb({ id, label, size = 72 }) {
  const url = useAssetUrl(id);
  const [big, setBig] = useState(false);
  if (!id) return null;
  return (
    <>
      <button type="button" class="photo-thumb" style={{ width: size + 'px', height: size + 'px' }} onClick={() => url && setBig(true)} aria-label={label}>
        {url ? <img src={url} alt={label} /> : <small>nėra telefone</small>}
        {label && <span class="photo-cap">{label}</span>}
      </button>
      {big &&
        createPortal(
          <div class="photo-full" onClick={() => setBig(false)}>
            <img src={url} alt={label} />
            {label && <div class="photo-full-cap">{label}</div>}
          </div>,
          document.body
        )}
    </>
  );
}

// Fotografuoti arba pasirinkti; grąžina naujo paveikslėlio id
export function PhotoPick({ id, label, onChange }) {
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!f) return;
    setBusy(true);
    try {
      const { blob } = await prepareImage(f, 1280);
      const nid = randomId(5);
      await putAsset(nid, blob);
      onChange(nid);
    } catch {
      toast('Nepavyko įkelti nuotraukos');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div class="photo-pick">
      {id ? <PhotoThumb id={id} label={label} /> : <div class="photo-empty">{label}</div>}
      <div class="stack tight">
        <label class="btn btn-sm">
          <Icon name="upload" size={14} /> {busy ? '…' : id ? 'Keisti' : 'Nufotografuoti'}
          <input type="file" accept="image/*" capture="environment" class="hide" onChange={pick} />
        </label>
        {id && (
          <button class="btn-sm btn-ghost" onClick={() => onChange(null)}>
            Pašalinti
          </button>
        )}
      </div>
    </div>
  );
}

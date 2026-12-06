import { useState } from 'preact/hooks';
import { useStore, setState, getState } from '../lib/store.js';
import { TopBar, SyncChip } from '../app.jsx';
import { Card, Field, Icon, QR, Scanner, Sheet, toast } from '../components/ui.jsx';
import { editSection, meOf } from '../lib/hooks.js';
import { sectionLabel } from '../lib/pkg.js';
import { fetchUpdate, publish, unpublishedSections, markSent, makeUpdateCode, importSealed, exportPackageText, shareText, shareFile, copyText, rawUrl } from '../lib/sync.js';
import { toDTG } from '../lib/geo.js';

function CodeSheet({ code, onClose }) {
  return (
    <Sheet title="Pakeitimų kodas" onClose={onClose}>
      <div class="stack">
        <p class="muted" style="margin:0">Nusiųsk BV per Signal arba leisk nuskenuoti. Kodas užšifruotas būrio raktu.</p>
        <QR text={code} />
        <div class="btn-row">
          <button class="btn-primary" onClick={async () => (await shareText(code, 'BŪRYS pakeitimai')) === 'copied' && toast('Nukopijuota')}>
            <Icon name="share" /> Siųsti
          </button>
          <button onClick={async () => (await copyText(code), toast('Nukopijuota'))}>
            <Icon name="copy" /> Kopijuoti
          </button>
        </div>
      </div>
    </Sheet>
  );
}

export function SyncView() {
  const s = useStore();
  const me = meOf(s);
  const isBV = me?.role === 'BV';
  const pending = unpublishedSections();
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [paste, setPaste] = useState('');
  const [scan, setScan] = useState(false);
  const [gh, setGh] = useState({ ...s.gh });
  const [showToken, setShowToken] = useState(false);

  const doImport = async (text) => {
    try {
      const changed = await importSealed(text.trim());
      toast(changed.length ? `Atnaujinta: ${changed.map((k) => sectionLabel(getState().pkg, k)).join(', ')}` : 'Naujų pakeitimų nebuvo');
      setPaste('');
    } catch (e) {
      toast(e.message);
    }
  };

  const doPublish = async () => {
    setBusy(true);
    try {
      await publish();
      toast('Paskelbta – kiti gaus per kelias minutes');
    } catch (e) {
      toast(e.message);
    } finally {
      setBusy(false);
    }
  };

  const saveGh = () => {
    const cfg = { owner: gh.owner.trim(), repo: gh.repo.trim(), branch: gh.branch.trim() || 'data', token: gh.token.trim() };
    const url = rawUrl(cfg, s.pkg.id);
    setState({ gh: cfg, updateUrl: url || s.updateUrl });
    if (url) editSection('meta', (d) => ({ ...d, updateUrl: url }));
    toast('Išsaugota');
  };

  return (
    <>
      <TopBar title="Sinchronizacija" back="/daugiau" right={<SyncChip />} />
      <main class="page">
        <a href="#/salia" class="card accent" style="display:block;text-decoration:none;color:inherit;margin-bottom:12px">
          <div class="row">
            <Icon name="sync" />
            <div class="grow">
              <div style="font-weight:800">Keistis šalia – be interneto</div>
              <small>QR arba Bluetooth / Quick Share / AirDrop</small>
            </div>
            <Icon name="chev" />
          </div>
        </a>
        <Card title="Atnaujinimai" kicker="Gauti iš interneto">
          <dl class="kv">
            <dt>Paskutinį kartą</dt>
            <dd>{s.lastSync ? toDTG(new Date(s.lastSync)) : 'niekada'}</dd>
            <dt>Šaltinis</dt>
            <dd class="mono" style="font-size:12px;word-break:break-all">{s.updateUrl || 'nenustatytas'}</dd>
          </dl>
          {s.syncError && <div class="banner bad" style="margin-top:8px">{s.syncError}</div>}
          <button class="btn-block" style="margin-top:10px" disabled={!s.updateUrl} onClick={async () => {
            const r = await fetchUpdate();
            toast(r.ok ? (r.changed?.length ? `Atnaujinta: ${r.changed.length} dal.` : 'Viskas naujausia') : r.reason === 'offline' ? 'Nėra interneto' : r.reason === 'unpublished' ? 'Internete dar nieko nepaskelbta' : r.reason);
          }}>
            <Icon name="sync" /> Atnaujinti dabar
          </button>
          <small style="display:block;margin-top:8px">Programėlė tikrina pati kas 5 min., kai yra internetas. Viskas, ką parsisiuntei, lieka telefone ir be ryšio.</small>
        </Card>

        <Card title="Mano pakeitimai" kicker="Siųsti kitiems" style="margin-top:12px">
          {pending.length ? (
            <ul style="margin:0 0 10px;padding-left:18px">
              {pending.map((k) => (
                <li>{sectionLabel(s.pkg, k)}</li>
              ))}
            </ul>
          ) : (
            <p class="muted">Nepaskelbtų pakeitimų nėra.</p>
          )}
          <div class="stack tight">
            {s.gh.token ? (
              <>
                <button class="btn-primary btn-block" disabled={busy} onClick={doPublish}>
                  <Icon name="upload" /> {busy ? 'Skelbiama…' : 'Paskelbti internetu'}
                </button>
                <label class="row" style="font-size:14px">
                  <input type="checkbox" checked={s.settings.autoPublish !== false} onChange={(e) => setState({ settings: { ...s.settings, autoPublish: e.currentTarget.checked } })} />
                  Skelbti automatiškai (po pakeitimų, kai yra internetas)
                </label>
              </>
            ) : (
              !isBV && <p class="muted" style="font-size:14px;margin:0">Neturi teisės skelbti internetu – nusiųsk pakeitimus BV kodu, jis juos įtrauks.</p>
            )}
            {!isBV && (
              <button class="btn-block" disabled={!pending.length} onClick={async () => {
                const c = await makeUpdateCode(pending);
                markSent(pending);
                setCode(c);
              }}>
                <Icon name="qr" /> Pakeitimų kodas BV (Signal / QR)
              </button>
            )}
            <button
              class="btn-block"
              onClick={async () => {
                const txt = await exportPackageText();
                await shareFile(txt, `${s.pkg.sections.meta.data.name.replace(/[^\wąčęėįšųūž]+/gi, '_')}_${toDTG(new Date()).replace(/\s/g, '')}.burys`);
              }}
            >
              <Icon name="download" /> Visas paketas failu (be interneto)
            </button>
          </div>
        </Card>

        <Card title="Gauti pakeitimus" kicker="Kodas, QR arba failas" style="margin-top:12px">
          <div class="stack tight">
            <Field multiline rows={3} value={paste} onInput={setPaste} placeholder="Įklijuok B1.… kodą" mono />
            <div class="btn-row">
              <button class="btn-primary" disabled={!paste.trim()} onClick={() => doImport(paste)}>
                Įkelti kodą
              </button>
              <button onClick={() => setScan(true)}>
                <Icon name="scan" /> QR
              </button>
              <label class="btn">
                <Icon name="upload" /> Failas
                <input
                  type="file"
                  class="hide"
                  onChange={async (e) => {
                    const f = e.currentTarget.files?.[0];
                    e.currentTarget.value = '';
                    if (f) doImport(await f.text());
                  }}
                />
              </label>
            </div>
          </div>
        </Card>

        {isBV && (
          <Card title="Skelbimas internetu" kicker="GitHub" style="margin-top:12px">
            <div class="stack">
              <div class="grid2">
                <Field label="Savininkas" value={gh.owner} onInput={(v) => setGh({ ...gh, owner: v })} placeholder="kapelsinas" />
                <Field label="Repo" value={gh.repo} onInput={(v) => setGh({ ...gh, repo: v })} placeholder="burys" />
              </div>
              <Field label="Šaka duomenims" value={gh.branch} onInput={(v) => setGh({ ...gh, branch: v })} placeholder="data" />
              <label class="field">
                GitHub raktas (fine-grained token)
                <div class="row">
                  <input type={showToken ? 'text' : 'password'} value={gh.token} onInput={(e) => setGh({ ...gh, token: e.currentTarget.value })} placeholder="github_pat_…" autocomplete="off" />
                  <button class="icon-btn" onClick={() => setShowToken(!showToken)} aria-label="Rodyti">
                    <Icon name="key" />
                  </button>
                </div>
              </label>
              <button class="btn-primary" onClick={saveGh}>
                Išsaugoti
              </button>
              <details>
                <summary class="muted" style="cursor:pointer">Kaip gauti raktą</summary>
                <ol style="padding-left:18px;font-size:14px">
                  <li>GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.</li>
                  <li>Repository access: <b>Only select repositories</b> → tik šis repo.</li>
                  <li>Permissions → Repository → <b>Contents: Read and write</b>. Daugiau nieko.</li>
                  <li>Expiration – iki pratybų pabaigos.</li>
                  <li>Nukopijuok ir įklijuok čia. Raktas saugomas tik šiame telefone (ir kvietimuose, kuriuose pažymėsi „teisė skelbti“).</li>
                </ol>
              </details>
              <small>Paketas repo saugomas tik užšifruotas – be kvietimo rakto jo niekas neperskaitys.</small>
            </div>
          </Card>
        )}

        {!isBV && (
          <Card title="Atnaujinimų adresas" style="margin-top:12px">
            <Field value={s.updateUrl} onInput={(v) => setState({ updateUrl: v.trim() })} mono hint="Paprastai nustatomas automatiškai iš kvietimo." />
          </Card>
        )}
      </main>
      {code && <CodeSheet code={code} onClose={() => setCode('')} />}
      {scan && (
        <Scanner
          onClose={() => setScan(false)}
          onResult={(t) => {
            setScan(false);
            doImport(t);
          }}
        />
      )}
    </>
  );
}

import { useEffect, useState } from 'preact/hooks';
import { getState, setState } from '../lib/store.js';
import { newKey } from '../lib/crypto.js';
import { newPackage, members, roleLabel, unitById } from '../lib/pkg.js';
import { demoPackage } from '../lib/demo.js';
import { detectGithub, rawUrl, parseInvite, fetchUpdate, importSealed, loginWithCode, inviteHash } from '../lib/sync.js';
import { Field, Icon, Scanner, toast } from '../components/ui.jsx';
import { InstallHint } from '../components/Install.jsx';

function Logo() {
  return <img class="logo" src="icons/icon-192.png" alt="" />;
}

function CodeLogin({ onBack }) {
  const g = detectGithub();
  const [code, setCode] = useState('');
  const [pass, setPass] = useState('');
  const [repo, setRepo] = useState(g.owner ? `${g.owner}/${g.repo}` : '');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    const [owner, r] = repo.split('/').map((x) => x.trim());
    setBusy(true);
    try {
      const inv = await loginWithCode(code.trim(), pass, owner, r);
      location.hash = inviteHash(inv);
    } catch (e) {
      toast(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div class="card stack">
      <h2>Prisijungti kodu</h2>
      <Field label="Būrio kodas" value={code} onInput={(v) => setCode(v.toUpperCase())} placeholder="K7X-Q2M" mono autoCapitalize="characters" autoComplete="off" />
      <Field label="Slaptažodis" type="password" value={pass} onInput={setPass} autoComplete="current-password" />
      {!g.owner && <Field label="Repozitorija (savininkas/pavadinimas)" value={repo} onInput={setRepo} placeholder="kapelsinas/burys" mono />}
      <small>Kodą ir slaptažodį sako būrio vadas. Prisijungęs pasirinksi save iš sąrašo.</small>
      <div class="btn-row">
        <button onClick={onBack}>Atgal</button>
        <button class="btn-primary" disabled={busy || !code.trim() || !pass} onClick={go}>
          {busy ? 'Tikrinama…' : 'Prisijungti'}
        </button>
      </div>
    </div>
  );
}

export function Welcome() {
  const [mode, setMode] = useState(null);
  const [f, setF] = useState({ name: '', rank: '', bv: '' });
  const [link, setLink] = useState('');
  const [scan, setScan] = useState(false);

  const create = () => {
    const pkg = newPackage({ name: f.name.trim() || '1 būrys', bvName: f.bv.trim(), bvRank: f.rank.trim() });
    const bvId = pkg._bvId;
    delete pkg._bvId;
    const g = detectGithub();
    const ghCfg = { owner: g.owner, repo: g.repo, branch: 'data', token: '' };
    const url = rawUrl(ghCfg, pkg.id);
    if (url) pkg.sections.meta.data.updateUrl = url;
    setState({ pkg, key: newKey(), meId: bvId, gh: ghCfg, updateUrl: url, lastPublished: 0, lastSync: 0, remoteU: {}, sentU: {}, assetsUp: {}, local: { casualties: [], checks: {}, readNotices: [], drafts: {} } });
    location.hash = '#/pradzia';
    toast('Būrys sukurtas');
  };

  const demo = () => {
    const { pkg, bvId } = demoPackage();
    setState({ pkg, key: newKey(), meId: bvId, gh: { owner: '', repo: '', branch: 'data', token: '' }, updateUrl: '', lastPublished: 0, lastSync: 0, remoteU: {}, sentU: {}, assetsUp: {}, local: { casualties: [], checks: {}, readNotices: [], drafts: {} }, settings: { ...getState().settings, setupDone: true } });
    location.hash = '#/';
    toast('Demo būrys įkeltas');
  };

  const useLink = (txt) => {
    const inv = parseInvite(txt);
    if (!inv) return toast('Tai ne BŪRYS kvietimas');
    location.hash = '#j=' + (txt.match(/#j=([A-Za-z0-9_-]+)/)?.[1] || txt.trim());
  };

  return (
    <div class="welcome">
      <div class="row">
        <Logo />
        <div>
          <h1 style="font-size:28px">BŪRYS</h1>
          <small>Misija, rolės ir sudėtis – telefone, net be ryšio.</small>
        </div>
      </div>

      {!mode && (
        <div class="stack">
          <button class="btn-primary btn-block" style="min-height:56px" onClick={() => setMode('create')}>
            Kurti būrį – esu būrio vadas
          </button>
          <button class="btn-block" style="min-height:56px" onClick={() => setMode('join')}>
            Turiu kvietimą
          </button>
          <button class="btn-block btn-ghost" onClick={() => setMode('code')}>
            <Icon name="key" /> Prisijungti kodu ir slaptažodžiu
          </button>
          <button class="btn-block btn-ghost" onClick={demo}>
            <Icon name="users" /> Išbandyti su demo būriu
          </button>
          <small style="margin-top:4px">Kvietimą (nuorodą ar QR) gausi iš būrio vado.</small>
          <div style="margin-top:8px">
            <InstallHint />
          </div>
        </div>
      )}

      {mode === 'create' && (
        <div class="card stack">
          <h2>Naujas būrys</h2>
          <Field label="Būrio pavadinimas" placeholder="pvz. 1 būrys, I MPK" value={f.name} onInput={(v) => setF({ ...f, name: v })} />
          <div class="grid2">
            <Field label="Tavo laipsnis" placeholder="kar." value={f.rank} onInput={(v) => setF({ ...f, rank: v })} />
            <Field label="Vardas, pavardė" placeholder="V. Pavardenis" value={f.bv} onInput={(v) => setF({ ...f, bv: v })} />
          </div>
          <div class="btn-row">
            <button onClick={() => setMode(null)}>Atgal</button>
            <button class="btn-primary" onClick={create}>Sukurti</button>
          </div>
        </div>
      )}

      {mode === 'code' && <CodeLogin onBack={() => setMode(null)} />}

      {mode === 'join' && (
        <div class="card stack">
          <h2>Prisijungti</h2>
          <button class="btn-primary btn-block" onClick={() => setScan(true)}>
            <Icon name="scan" /> Skenuoti QR kodą
          </button>
          <Field label="arba įklijuok nuorodą" multiline rows={3} value={link} onInput={setLink} placeholder="https://…#j=…" />
          <div class="btn-row">
            <button onClick={() => setMode(null)}>Atgal</button>
            <button class="btn-primary" disabled={!link.trim()} onClick={() => useLink(link)}>
              Tęsti
            </button>
          </div>
        </div>
      )}
      {scan && (
        <Scanner
          onClose={() => setScan(false)}
          onResult={(t) => {
            setScan(false);
            useLink(t);
          }}
        />
      )}
    </div>
  );
}

export function JoinView({ invite, onDone }) {
  const s = getState();
  const conflict = s.pkg && s.pkg.id !== invite.p;
  const [confirmReplace, setConfirmReplace] = useState(!conflict);
  const [phase, setPhase] = useState('loading'); // loading | ready | need-file | error
  const [err, setErr] = useState('');
  const [pick, setPick] = useState(invite.m || '');

  const start = async () => {
    const st = getState();
    const sameP = st.pkg && st.pkg.id === invite.p;
    const gh = invite.t ? { owner: invite.o || st.gh.owner, repo: invite.r || st.gh.repo, branch: invite.b || 'data', token: invite.t } : sameP ? st.gh : { ...st.gh, token: '' };
    setState({
      pkg: sameP ? st.pkg : null,
      key: invite.k,
      updateUrl: invite.u || (sameP ? st.updateUrl : ''),
      gh,
      lastSync: sameP ? st.lastSync : 0,
      lastPublished: sameP ? st.lastPublished : 0,
      remoteU: sameP ? st.remoteU : {},
      sentU: sameP ? st.sentU : {},
      assetsUp: sameP ? st.assetsUp : {},
      local: sameP ? st.local : { casualties: [], checks: {}, readNotices: [], drafts: {} }
    });
    if (getState().pkg) return setPhase('ready');
    if (!invite.u) return setPhase('need-file');
    const r = await fetchUpdate();
    if (r.ok && getState().pkg) setPhase('ready');
    else {
      setErr(r.reason === 'offline' ? 'Nėra interneto.' : r.reason === 'unpublished' ? 'BV dar nepaskelbė būrio internete.' : r.reason || '');
      setPhase('need-file');
    }
  };

  useEffect(() => {
    if (confirmReplace) start();
  }, [confirmReplace]);

  const onFile = async (e) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    try {
      await importSealed(await file.text(), invite.k);
      if (getState().pkg?.id !== invite.p) throw new Error('Šis failas skirtas kitam būriui');
      setPhase('ready');
    } catch (x) {
      toast(x.message);
    }
  };

  const pkg = getState().pkg;
  const all = pkg ? members(pkg) : [];
  const me = all.find((m) => m.id === pick);

  if (!confirmReplace) {
    return (
      <div class="welcome">
        <h1>Kitas būrys</h1>
        <div class="banner warn">Šiame telefone jau yra būrys „{s.pkg.sections.meta?.data?.name}“. Prisijungus prie naujo, senojo duomenys šiame įrenginyje bus pakeisti.</div>
        <div class="btn-row">
          <button onClick={onDone}>Atšaukti</button>
          <button class="btn-primary" onClick={() => setConfirmReplace(true)}>
            Pakeisti
          </button>
        </div>
      </div>
    );
  }

  return (
    <div class="welcome">
      <div class="row">
        <Logo />
        <div>
          <h1>Prisijungimas</h1>
          <small>{pkg ? pkg.sections.meta?.data?.name : 'BŪRYS'}</small>
        </div>
      </div>

      {phase === 'loading' && <div class="banner">Parsisiunčiamas būrio paketas…</div>}

      {phase === 'need-file' && (
        <div class="card stack">
          <h2>Reikia paketo</h2>
          <p class="muted">{err} Paketo parsisiųsti nepavyko. Jei esi be ryšio, paprašyk vado atsiųsti paketo failą (.burys) per Signal ir jį pasirink:</p>
          <label class="btn btn-primary btn-block">
            <Icon name="upload" /> Pasirinkti paketo failą
            <input type="file" class="hide" onChange={onFile} />
          </label>
          <button class="btn-block" onClick={start}>
            <Icon name="sync" /> Bandyti dar kartą
          </button>
        </div>
      )}

      {phase === 'ready' && (
        <div class="card stack">
          {me && invite.m ? (
            <>
              <div class="kicker">Tu esi</div>
              <div class="huge">{me.name}</div>
              <div>
                <span class="chip accent">{roleLabel(me.role)}</span> <span class="chip">{unitById(pkg, me.unitId)?.name}</span>
              </div>
              {invite.t && <div class="banner ok">Tau suteikta teisė skelbti pakeitimus.</div>}
            </>
          ) : (
            <>
              <h2>Kas tu?</h2>
              <p class="muted">Pasirink save iš sąrašo. Jei savęs nerandi – paprašyk vado tave pridėti.</p>
              <select value={pick} onChange={(e) => setPick(e.currentTarget.value)}>
                <option value="">– pasirink –</option>
                {all.map((m) => (
                  <option value={m.id}>
                    {m.name} – {roleLabel(m.role)}
                  </option>
                ))}
              </select>
            </>
          )}
          <button
            class="btn-primary btn-block"
            style="min-height:52px"
            disabled={!me}
            onClick={() => {
              setState({ meId: me.id });
              onDone();
            }}
          >
            Pradėti
          </button>
        </div>
      )}
    </div>
  );
}

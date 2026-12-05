import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Icon, ListEditor, useNow } from '../components/ui.jsx';
import { can, editSection } from '../lib/hooks.js';
import { members, units, roleShort, currentPassword, runningPassword, passwordsSorted, pwStart } from '../lib/pkg.js';
import { PhotoThumb, PhotoPick } from '../components/Photo.jsx';
import { toDTG } from '../lib/geo.js';
import { randomId } from '../lib/crypto.js';
import { parseCoord, toMGRS } from '../lib/geo.js';

export function Comms() {
  const s = useStore();
  const pkg = s.pkg;
  const c = pkg.sections.comms.data;
  const editable = can('comms', s);
  const [edit, setEdit] = useState(false);
  const now = useNow(30000);
  const pw = currentPassword(c, now);
  const run = runningPassword(c, now);
  const set = (fn) => editSection('comms', (d) => (fn(d), d));
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const nowS = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  const autoCalls = [
    ...units(pkg).filter((u) => u.callsign).map((u) => ({ who: u.name, callsign: u.callsign })),
    ...members(pkg).filter((m) => m.callsign).map((m) => ({ who: `${roleShort(m.role)} ${m.name}`, callsign: m.callsign }))
  ];

  return (
    <>
      <TopBar
        title="Ryšiai"
        sub="5. Vadovavimas ir ryšiai"
        back="/daugiau"
        right={
          editable && (
            <button class={`btn-sm ${edit ? 'btn-primary' : ''}`} onClick={() => setEdit(!edit)}>
              <Icon name={edit ? 'check' : 'edit'} size={16} /> {edit ? 'Baigti' : 'Redaguoti'}
            </button>
          )
        }
      />
      <main class="page">
        {!edit ? (
          <>
            <div class="card accent">
              <div class="kicker">Slaptažodis dabar</div>
              <div class="huge mono">{pw ? `${pw.challenge} / ${pw.reply}` : '–'}</div>
              <small>Greitas ({run.even ? 'lyginė' : 'nelyginė'} d.): <b class="mono">{run.text || '–'}</b></small>
            </div>

            <div class="section-title">PACE</div>
            <div class="card">
              <dl class="kv" style="margin:0">
                {['p', 'a', 'c', 'e'].map((k) => (
                  <>
                    <dt class="upper" style="font-weight:800">{k}</dt>
                    <dd>{c.pace[k] || '–'}</dd>
                  </>
                ))}
              </dl>
            </div>

            <div class="section-title">Dažniai</div>
            <div class="card tight">
              <table class="simple">
                <tr>
                  <th>Tinklas</th>
                  <th>Pagrindinis</th>
                  <th>Atsarginis</th>
                </tr>
                {c.nets.map((n) => (
                  <tr>
                    <td>{n.name}</td>
                    <td class="mono">{n.primary || '–'}</td>
                    <td class="mono">{n.alt || '–'}</td>
                  </tr>
                ))}
              </table>
              {c.radioChecks && (
                <p style="margin:8px 0 0">
                  <small>Ryšio patikros: </small>
                  {c.radioChecks}
                </p>
              )}
            </div>

            <div class="section-title">Šaukiniai</div>
            <div class="card tight">
              <table class="simple">
                {[...c.callsigns, ...autoCalls].map((x) => (
                  <tr>
                    <td class="mono" style="font-weight:800;width:90px">{x.callsign}</td>
                    <td>{x.who}</td>
                  </tr>
                ))}
              </table>
            </div>

            <div class="section-title">Slaptažodžiai (artimo atpažinimo)</div>
            <div class="card tight">
              {c.passwords.length ? (
                <div class="stack tight">
                  {passwordsSorted(c).map((p, i, arr) => {
                    const end = arr[i + 1] ? pwStart(arr[i + 1]) : null;
                    const isCur = pw && p.id === pw.id;
                    const past = end && end <= nowS;
                    return (
                      <div class={`pw-row ${isCur ? 'cur' : ''}`} style={past ? 'opacity:.45' : ''}>
                        <div class="grow">
                          <small class="mono">
                            {toDTG(new Date(pwStart(p))).slice(0, 8)} → {end ? toDTG(new Date(end)).slice(0, 8) : '…'}
                          </small>
                          <div class="mono" style="font-weight:800;font-size:18px">
                            {p.challenge || '–'} / {p.reply || '–'}
                          </div>
                          {(p.visual?.qText || p.visual?.aText) && (
                            <small>
                              Vaizdinis: {p.visual.qText || '…'} / {p.visual.aText || '…'}
                            </small>
                          )}
                        </div>
                        {p.visual?.q && <PhotoThumb id={p.visual.q} label="Klausimas" size={56} />}
                        {p.visual?.a && <PhotoThumb id={p.visual.a} label="Atsakymas" size={56} />}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <small>Neįvesta.</small>
              )}
              <div class="divider" />
              <dl class="kv" style="margin:0">
                <dt>Greitas, lyginės d.</dt>
                <dd class="mono">{c.running.even}</dd>
                <dt>Greitas, nelyginės d.</dt>
                <dd class="mono">{c.running.odd}</dd>
                <dt>Atpažinimas dieną</dt>
                <dd>{c.recognition.day || '–'}</dd>
                <dt>Atpažinimas naktį</dt>
                <dd>{c.recognition.night || '–'}</dd>
              </dl>
            </div>

            <div class="section-title">Kodiniai žodžiai</div>
            <div class="card tight">
              {c.codewords.length ? (
                <table class="simple">
                  {c.codewords.map((w) => (
                    <tr>
                      <td class="mono" style="font-weight:800">{w.word}</td>
                      <td>{w.meaning}</td>
                    </tr>
                  ))}
                </table>
              ) : (
                <small>Neįvesta.</small>
              )}
            </div>

            <div class="section-title">Kodiniai taškai</div>
            <div class="card tight">
              {c.codepoints.length ? (
                <table class="simple">
                  {c.codepoints.map((p) => (
                    <tr>
                      <td class="mono" style="font-weight:800">{p.code}</td>
                      <td>
                        {p.desc}
                        {p.mgrs && <div class="mono muted" style="font-size:12px">{p.mgrs}</div>}
                      </td>
                    </tr>
                  ))}
                </table>
              ) : (
                <small>Neįvesta.</small>
              )}
            </div>
            {c.notes && (
              <>
                <div class="section-title">Pastabos</div>
                <div class="card pre">{c.notes}</div>
              </>
            )}
          </>
        ) : (
          <div class="stack">
            <Card title="PACE">
              <div class="stack">
                {['p', 'a', 'c', 'e'].map((k) => (
                  <Field label={{ p: 'P – pagrindinis', a: 'A – alternatyvus', c: 'C – nenumatytam atvejui', e: 'E – kritinis' }[k]} value={c.pace[k]} onInput={(v) => set((d) => (d.pace[k] = v))} />
                ))}
              </div>
            </Card>
            <div class="section-title">Tinklai ir dažniai</div>
            <ListEditor
              items={c.nets}
              onChange={(items) => set((d) => (d.nets = items))}
              addLabel="Tinklas"
              newItem={() => ({ id: randomId(3), name: '', primary: '', alt: '' })}
              render={(n, patch) => (
                <>
                  <Field label="Tinklas" value={n.name} onInput={(v) => patch({ name: v })} />
                  <div class="grid2">
                    <Field label="Pagrindinis" value={n.primary} onInput={(v) => patch({ primary: v })} mono />
                    <Field label="Atsarginis" value={n.alt} onInput={(v) => patch({ alt: v })} mono />
                  </div>
                </>
              )}
            />
            <Field label="Ryšio patikros" value={c.radioChecks} onInput={(v) => set((d) => (d.radioChecks = v))} placeholder="1000, 1400, 1800; radijo tyla iki kontakto" />
            <div class="section-title">Papildomi šaukiniai</div>
            <small>Būrio narių ir padalinių šaukiniai imami iš sudėties automatiškai.</small>
            <ListEditor
              items={c.callsigns}
              onChange={(items) => set((d) => (d.callsigns = items))}
              addLabel="Šaukinys"
              newItem={() => ({ id: randomId(3), who: '', callsign: '' })}
              render={(x, patch) => (
                <div class="grid2">
                  <Field label="Kas" value={x.who} onInput={(v) => patch({ who: v })} />
                  <Field label="Šaukinys" value={x.callsign} onInput={(v) => patch({ callsign: v })} mono />
                </div>
              )}
            />
            <div class="section-title">Slaptažodžiai</div>
            <small style="display:block;margin:-4px 2px 8px">Kiekvienas galioja nuo savo pradžios iki kito pradžios (pvz. vienas iki vidurnakčio, kitas – po).</small>
            <ListEditor
              items={c.passwords}
              onChange={(items) => set((d) => (d.passwords = items))}
              addLabel="Slaptažodis"
              newItem={() => {
                const list = passwordsSorted(c);
                const last = list[list.length - 1];
                let start;
                if (last) {
                  const d = new Date(pwStart(last));
                  d.setDate(d.getDate() + 1);
                  d.setHours(0, 0, 0, 0);
                  start = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                } else {
                  const d = new Date();
                  d.setMinutes(0, 0, 0);
                  start = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                }
                return { id: randomId(3), start, challenge: '', reply: '', visual: {} };
              }}
              render={(p, patch) => (
                <>
                  <label class="field">
                    Galioja nuo
                    <input type="datetime-local" value={pwStart(p)} onInput={(e) => patch({ start: e.currentTarget.value, date: undefined, from: undefined, to: undefined })} />
                  </label>
                  <div class="grid2">
                    <Field label="Klausimas" value={p.challenge} onInput={(v) => patch({ challenge: v.toUpperCase() })} mono />
                    <Field label="Atsakymas" value={p.reply} onInput={(v) => patch({ reply: v.toUpperCase() })} mono />
                  </div>
                  <details>
                    <summary class="muted" style="cursor:pointer;padding:4px 0">Vaizdinis slaptažodis (nuotraukos)</summary>
                    <div class="stack" style="margin-top:8px">
                      <Field label="Klausimas – ką rodo" value={p.visual?.qText || ''} onInput={(v) => patch({ visual: { ...(p.visual || {}), qText: v } })} placeholder="pvz. 3 pirštai" />
                      <PhotoPick id={p.visual?.q} label="Klausimas" onChange={(id) => patch({ visual: { ...(p.visual || {}), q: id } })} />
                      <Field label="Atsakymas – ką rodo" value={p.visual?.aText || ''} onInput={(v) => patch({ visual: { ...(p.visual || {}), aText: v } })} placeholder="pvz. delnas prie šalmo" />
                      <PhotoPick id={p.visual?.a} label="Atsakymas" onChange={(id) => patch({ visual: { ...(p.visual || {}), a: id } })} />
                    </div>
                  </details>
                </>
              )}
            />
            <Card title="Greitas slaptažodis ir atpažinimas">
              <div class="stack">
                <Field label="Lyginės dienos" value={c.running.even} onInput={(v) => set((d) => (d.running.even = v.toUpperCase()))} mono />
                <Field label="Nelyginės dienos" value={c.running.odd} onInput={(v) => set((d) => (d.running.odd = v.toUpperCase()))} mono />
                <Field label="Tolimo atpažinimo signalas dieną" value={c.recognition.day} onInput={(v) => set((d) => (d.recognition.day = v))} />
                <Field label="Tolimo atpažinimo signalas naktį" value={c.recognition.night} onInput={(v) => set((d) => (d.recognition.night = v))} />
              </div>
            </Card>
            <div class="section-title">Kodiniai žodžiai</div>
            <ListEditor
              items={c.codewords}
              onChange={(items) => set((d) => (d.codewords = items))}
              addLabel="Kodinis žodis"
              newItem={() => ({ id: randomId(3), word: '', meaning: '' })}
              render={(w, patch) => (
                <div class="grid2">
                  <Field label="Žodis" value={w.word} onInput={(v) => patch({ word: v.toUpperCase() })} mono />
                  <Field label="Reikšmė" value={w.meaning} onInput={(v) => patch({ meaning: v })} />
                </div>
              )}
            />
            <div class="section-title">Kodiniai taškai</div>
            <ListEditor
              items={c.codepoints}
              onChange={(items) => set((d) => (d.codepoints = items))}
              addLabel="Kodinis taškas"
              newItem={() => ({ id: randomId(3), code: '', desc: '', mgrs: '' })}
              render={(p, patch) => (
                <>
                  <div class="grid2">
                    <Field label="Kodas" value={p.code} onInput={(v) => patch({ code: v.toUpperCase() })} mono />
                    <Field label="Aprašymas" value={p.desc} onInput={(v) => patch({ desc: v })} />
                  </div>
                  <Field
                    label="Koordinatės (MGRS)"
                    value={p.mgrs}
                    mono
                    onInput={(v) => patch({ mgrs: v })}
                    onBlur={() => {
                      const pc = parseCoord(p.mgrs);
                      if (pc) patch({ mgrs: toMGRS(pc.lat, pc.lon) });
                    }}
                  />
                </>
              )}
            />
            <Field label="Pastabos" multiline value={c.notes} onInput={(v) => set((d) => (d.notes = v))} />
          </div>
        )}
      </main>
    </>
  );
}

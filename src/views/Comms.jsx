import { useState } from 'preact/hooks';
import { useStore } from '../lib/store.js';
import { TopBar } from '../app.jsx';
import { Card, Field, Icon, ListEditor, useNow } from '../components/ui.jsx';
import { can, editSection } from '../lib/hooks.js';
import { members, units, roleShort, currentPassword, runningPassword } from '../lib/pkg.js';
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
                <table class="simple">
                  <tr>
                    <th>Data</th>
                    <th>Laikas</th>
                    <th>Slaptažodis</th>
                  </tr>
                  {[...c.passwords]
                    .sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from))
                    .map((p) => (
                      <tr style={pw && p.id === pw.id ? 'color:var(--accent);font-weight:800' : p.date < today ? 'opacity:.5' : ''}>
                        <td class="nowrap">{p.date?.slice(5)}</td>
                        <td class="nowrap mono">{p.from}–{p.to}</td>
                        <td class="mono">{p.challenge} / {p.reply}</td>
                      </tr>
                    ))}
                </table>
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
            <ListEditor
              items={c.passwords}
              onChange={(items) => set((d) => (d.passwords = items))}
              addLabel="Slaptažodis"
              newItem={() => {
                const last = c.passwords[c.passwords.length - 1];
                return { id: randomId(3), date: last?.date || today, from: last?.to === '24:00' ? '00:00' : last?.to || '00:00', to: last?.to === '12:00' ? '24:00' : '12:00', challenge: '', reply: '' };
              }}
              render={(p, patch) => (
                <>
                  <div class="row">
                    <input type="date" value={p.date} onInput={(e) => patch({ date: e.currentTarget.value })} />
                    <input class="mono" style="max-width:84px" value={p.from} onInput={(e) => patch({ from: e.currentTarget.value })} placeholder="00:00" />
                    <input class="mono" style="max-width:84px" value={p.to} onInput={(e) => patch({ to: e.currentTarget.value })} placeholder="12:00" />
                  </div>
                  <div class="grid2">
                    <Field label="Klausimas" value={p.challenge} onInput={(v) => patch({ challenge: v.toUpperCase() })} mono />
                    <Field label="Atsakymas" value={p.reply} onInput={(v) => patch({ reply: v.toUpperCase() })} mono />
                  </div>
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

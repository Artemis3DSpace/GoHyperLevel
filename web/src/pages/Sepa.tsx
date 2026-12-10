import { useEffect, useState } from 'react';
import { api, dt, money } from '../api';
import { Badge, Check, Copy, Empty, Field, Input, Link, Modal, PageHead, Select, Spinner, Stat, Tabs, Textarea, act, useLoad } from '../ui';
import { Callout, Facts, Fold, Item, Panel, euroText, parseEuro } from './CreatorKit';
import { CollectTab, RunsTab, SeqBadge, TransfersTab, ymdDe } from './SepaRuns';
import './sepa.css';
import { SortableGrid } from '../sortable/Sortable';

/**
 * SEPA without a payment provider (docs/sepa.md): mandates per contact (paper or online with proof), collection runs with
 * pre-notification and pain.008 file, returns, transfer files (pain.001) for supplier invoices and payout lists, settings.
 */

const TONE: Record<string, 'gray' | 'green' | 'red' | 'blue' | 'yellow' | 'purple'> = { pending: 'yellow', active: 'green', suspended: 'red', revoked: 'gray', expired: 'gray', used: 'gray', final: 'gray' };
const MandateBadge = ({ m }: { m: { status: string; status_label: string } }) => <Badge tone={TONE[m.status] ?? 'gray'}>{m.status_label}</Badge>;

// --- contact picker ---------------------------------------------------------------------------------------------------------

function ContactPicker({ value, onChange }: { value: { id: string; name: string } | null; onChange: (c: { id: string; name: string } | null) => void }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState<any[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return setFound([]);
    const t = setTimeout(() => api.get(`/api/contacts?q=${encodeURIComponent(q.trim())}&limit=6`).then((r) => setFound(r.contacts ?? r ?? [])).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [q]);
  const label = (c: any) => [c.first_name, c.last_name].filter(Boolean).join(' ') || c.company || c.email || 'Contact';
  if (value)
    return (
      <div className="sepa-picked">
        <strong>{value.name}</strong>
        <button type="button" className="btn secondary small" onClick={() => onChange(null)}>
          Change
        </button>
      </div>
    );
  return (
    <>
      <Field label="Find contact">
        <Input value={q} onChange={setQ} placeholder="Name, company or email" autoFocus />
      </Field>
      <div className="cr-list">
        {found.map((c) => (
          <Item key={c.id} onClick={() => onChange({ id: c.id, name: label(c) })}>
            <strong>{label(c)}</strong> {c.email && <span className="muted small">{c.email}</span>}
          </Item>
        ))}
      </div>
    </>
  );
}

// --- dialogs ------------------------------------------------------------------------------------------------------------------

function PaperDialog({ onClose, onSaved }: { onClose: () => void; onSaved: (id: string) => void }) {
  const [c, setC] = useState<{ id: string; name: string } | null>(null);
  const [f, setF] = useState<Record<string, string>>({ scheme: 'CORE', kind: 'RCUR', signed_at: new Date().toISOString().slice(0, 10), country: '' });
  const set = (k: string) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    const r = await act(() => api.post('/api/sepa/mandates', { ...f, contact_id: c?.id }), 'Mandate saved');
    if (r) onSaved(r.id);
  };
  return (
    <Modal
      title="Record paper mandate"
      onClose={onClose}
      footer={
        <button className="btn" onClick={save} disabled={!c} data-tour="sepa-paper-save">
          Save mandate
        </button>
      }
    >
      <p className="cr-hint">For mandates signed on paper (or as a PDF). Keep the original – for 14 months after the last collection.</p>
      <ContactPicker value={c} onChange={(v) => (setC(v), v && !f.holder && set('holder')(v.name))} />
      {c && (
        <>
          <Field label="Account holder">
            <Input value={f.holder} onChange={set('holder')} maxLength={70} />
          </Field>
          <div className="row">
            <Field label="IBAN">
              <Input value={f.iban} onChange={set('iban')} placeholder="DE89 3704 0044 0532 0130 00" spellCheck={false} />
            </Field>
            <Field label="BIC (optional)" hint="Required outside the EEA (e.g. CH, GB)">
              <Input value={f.bic} onChange={set('bic')} maxLength={11} spellCheck={false} />
            </Field>
          </div>
          <div className="row">
            <Field label="Unterschrieben am">
              <Input type="date" value={f.signed_at} onChange={set('signed_at')} />
            </Field>
            <Field label="Ort der Unterschrift">
              <Input value={f.signed_place} onChange={set('signed_place')} maxLength={60} />
            </Field>
          </div>
          <div className="row">
            <Field label="Lastschriftart">
              <Select value={f.scheme} onChange={set('scheme')} options={[['CORE', 'Basislastschrift (CORE)'], ['B2B', 'Firmenlastschrift (B2B)']]} />
            </Field>
            <Field label="Mandate for">
              <Select value={f.kind} onChange={set('kind')} options={[['RCUR', 'Wiederkehrende Zahlungen'], ['OOFF', 'One time payment fee']]} />
            </Field>
          </div>
          <Field label="Mandate reference (optional)" hint="Leave empty: HyperLevel assigns the next number. The reference on the paper mandate must match exactly.">
            <Input value={f.reference} onChange={set('reference')} maxLength={35} spellCheck={false} />
          </Field>
          <Fold title="Account holder address (required outside the EEA)">
            <Field label="Street and house number">
              <Input value={f.street} onChange={set('street')} />
            </Field>
            <div className="row">
              <Field label="Postcode">
                <Input value={f.postal_code} onChange={set('postal_code')} />
              </Field>
              <Field label="City">
                <Input value={f.city} onChange={set('city')} />
              </Field>
              <Field label="Country (code)">
                <Input value={f.country} onChange={set('country')} maxLength={2} placeholder="DE" />
              </Field>
            </div>
          </Fold>
        </>
      )}
    </Modal>
  );
}

function RequestDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [c, setC] = useState<{ id: string; name: string } | null>(null);
  const [scheme, setScheme] = useState('CORE');
  const [kind, setKind] = useState('RCUR');
  const [send, setSend] = useState(true);
  const [done, setDone] = useState<any>(null);
  const go = async () => {
    const r = await act(() => api.post('/api/sepa/mandates/request', { contact_id: c?.id, scheme, kind, send }), 'Online-Mandat angelegt');
    if (r) (setDone(r), onSaved());
  };
  return (
    <Modal
      title="Online-Mandat anfordern"
      onClose={onClose}
      footer={
        done ? (
          <button className="btn" onClick={onClose}>
            Fertig
          </button>
        ) : (
          <button className="btn" onClick={go} disabled={!c} data-tour="sepa-request-send">
            Link erzeugen
          </button>
        )
      }
    >
      {done ? (
        <>
          <Callout tone={done.mail && !done.mail.sent ? 'warn' : 'info'}>{done.mail ? (done.mail.sent ? 'Der Link ist per E-Mail unterwegs.' : `Nicht gesendet: ${done.mail.error}`) : 'Gib den Link an die Person weiter.'}</Callout>
          <Field label={`Link zum Mandat ${done.reference}`}>
            <div className="sepa-link">
              <code>{done.capture_url}</code>
              <Copy text={done.capture_url} />
            </div>
          </Field>
          <p className="muted small">Valid until {dt(done.capture_expires_at)}. The person reads the mandate text, enters their account and confirms – we store time, IP network, browser fingerprint and the text checksum.</p>
        </>
      ) : (
        <>
          <p className="cr-hint">The person gets a personal link to a page with the mandate text. They enter their account themselves – you then see the IBAN masked in the list.</p>
          <ContactPicker value={c} onChange={setC} />
          {c && (
            <>
              <div className="row">
                <Field label="Lastschriftart">
                  <Select value={scheme} onChange={setScheme} options={[['CORE', 'Basislastschrift (CORE)'], ['B2B', 'Firmenlastschrift (B2B)']]} />
                </Field>
                <Field label="Mandate for">
                  <Select value={kind} onChange={setKind} options={[['RCUR', 'Wiederkehrende Zahlungen'], ['OOFF', 'One time payment fee']]} />
                </Field>
              </div>
              <Check checked={send} onChange={setSend} label="Link gleich per E-Mail an den Kontakt senden" />
            </>
          )}
        </>
      )}
    </Modal>
  );
}

function MandateDialog({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const { data: m, reload } = useLoad(() => api.get(`/api/sepa/mandates/${id}`), [id]);
  if (!m)
    return (
      <Modal title="SEPA-Mandat" onClose={onClose}>
        <Spinner />
      </Modal>
    );
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    if (await act(fn, ok)) (reload(), onChanged());
  };
  const revoke = () => {
    const reason = window.prompt('Warum endet das Mandat? (z. B. „Kunde hat widerrufen“)', '');
    if (reason !== null) void run(() => api.post(`/api/sepa/mandates/${id}/revoke`, { reason }), 'Mandat widerrufen');
  };
  const proof = m.proof ?? {};
  const live = ['pending', 'active', 'suspended'].includes(m.status);
  return (
    <Modal
      title={`SEPA-Mandat ${m.reference}`}
      wide
      onClose={onClose}
      footer={
        <>
          {m.status === 'suspended' && (
            <button className="btn" onClick={() => run(() => api.post(`/api/sepa/mandates/${id}/reactivate`), 'Mandat wieder freigegeben')}>
              Wieder freigeben
            </button>
          )}
          {m.status === 'active' && m.kind === 'RCUR' && m.next_seq !== 'FRST' && (
            <button className="btn secondary" onClick={() => run(() => api.patch(`/api/sepa/mandates/${id}`, { final_next: !m.final_next }), m.final_next ? 'Wieder normale Folgelastschrift' : 'The next direct debit will be the last one')}>
              {m.final_next ? 'Doch nicht der letzte Einzug' : 'The next direct debit will be the last one'}
            </button>
          )}
          {live && (
            <button className="btn danger" onClick={revoke}>
              Widerrufen
            </button>
          )}
        </>
      }
    >
      <Facts
        rows={[
          ['Contact', m.contact ? <Link to={`contacts/${m.contact_id}`}>{m.contact.name}</Link> : 'nicht (mehr) zugeordnet'],
          ['Status', <MandateBadge key="s" m={m} />],
          ['Next direct debit', m.next_seq ? <SeqBadge key="q" seq={m.next_seq} label={m.next_seq_label} /> : ''],
          ['Lastschriftart', m.scheme_label],
          ['Mandate for', m.kind === 'OOFF' ? 'eine einmalige Zahlung' : 'wiederkehrende Zahlungen'],
          ['Kontoinhaber', m.holder],
          ['IBAN', m.iban],
          ['BIC', m.bic],
          ['Anschrift', [m.street, [m.postal_code, m.city].filter(Boolean).join(' '), m.country].filter(Boolean).join(', ')],
          ['Signed', m.signed_at ? `${ymdDe(m.signed_at)}${m.signed_place ? ` in ${m.signed_place}` : ''}` : ''],
          ['Erfasst', m.source === 'online' ? 'online over the Mandats-Link' : m.source === 'import' ? 'importiert' : 'Papier-Mandat'],
          ['Erste / letzte Lastschrift', m.first_used_at ? `${ymdDe(m.first_used_at)} / ${ymdDe(m.last_used_at)}` : ''],
          ['Expiration', m.expires_on ? `${ymdDe(m.expires_on)} (36 Monate ohne Einzug)` : ''],
          ['Ended', m.ended_at ? `${dt(m.ended_at)}${m.end_reason ? ` – ${m.end_reason}` : ''}` : ''],
        ]}
      />
      {m.status === 'pending' && (
        <Panel title="Mandate link" sub={m.capture_url ? `Valid until ${dt(m.capture_expires_at)}` : 'The link has expired.'}>
          {m.capture_url && (
            <div className="sepa-link">
              <code>{m.capture_url}</code>
              <Copy text={m.capture_url} />
            </div>
          )}
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn secondary" onClick={() => run(() => api.post(`/api/sepa/mandates/${id}/link`, { send: true }), 'Neuer Link gesendet')}>
              Neuen Link per E-Mail senden
            </button>
            <button className="btn secondary" onClick={() => run(() => api.post(`/api/sepa/mandates/${id}/link`, {}), 'Neuer Link erzeugt')}>
              Nur neuen Link erzeugen
            </button>
          </div>
        </Panel>
      )}
      {proof.method === 'online' && (
        <Fold title="Nachweis der Zustimmung" open>
          <Facts
            rows={[
              ['Time', dt(proof.signed_at)],
              ['IP-Netz', proof.ip_net || '–'],
              ['Browser-Fingerabdruck', proof.ua_digest || '–'],
              ['checksum des Textes (SHA-256)', <code key="h" className="sepa-hash">{proof.text_hash}</code>],
            ]}
          />
        </Fold>
      )}
      {m.text && (
        <Fold title="Mandatstext">
          <div className="sepa-text">{m.text}</div>
        </Fold>
      )}
      <h4 className="sepa-h4">Lastschriften</h4>
      <div className="cr-list">
        {m.collections.map((x: any) => (
          <Item key={x.id} side={<Badge tone={x.status === 'paid' ? 'green' : x.status === 'returned' ? 'red' : x.status === 'dropped' ? 'gray' : 'yellow'}>{x.status === 'paid' ? 'paid' : x.status === 'returned' ? `returned ${x.return_code}` : x.status === 'dropped' ? 'removed' : x.status === 'draft' ? 'announced' : 'submitted'}</Badge>}>
            <strong>{x.invoice_number || 'Invoice'}</strong> · {money(x.amount_cents)} · {x.seq} <span className="muted small">due {ymdDe(x.exec_date)}</span>
          </Item>
        ))}
        {!m.collections.length && <p className="muted">Noch keine Lastschrift mit diesem Mandat.</p>}
      </div>
    </Modal>
  );
}

// --- tabs ------------------------------------------------------------------------------------------------------------------------

function MandatesTab({ reloadOverview }: { reloadOverview: () => void }) {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [dialog, setDialog] = useState<'' | 'paper' | 'online'>('');
  const [open, setOpen] = useState('');
  const list = useLoad(() => api.get(`/api/sepa/mandates?${new URLSearchParams({ ...(status ? { status } : {}), ...(q.trim() ? { q: q.trim() } : {}) })}`), [status, q]);
  const changed = () => (list.reload(), reloadOverview());
  return (
    <Panel
      wide
      title="Mandate"
      sub="Without a valid mandate there is no direct debit. A mandate expires if nothing is collected for 36 months."
      tour="sepa-mandates"
      actions={
        <>
          <button className="btn" onClick={() => setDialog('online')} data-tour="sepa-new-online">
            Online-Mandat anfordern
          </button>
          <button className="btn secondary" onClick={() => setDialog('paper')} data-tour="sepa-new-paper">
            Papier-Mandat erfassen
          </button>
        </>
      }
    >
      <div className="row sepa-filter">
        <Field label="Search">
          <Input value={q} onChange={setQ} placeholder="Referenz, Inhaber, Kontakt" />
        </Field>
        <Field label="Status">
          <Select value={status} onChange={setStatus} options={[['', 'All'], ['active', 'Active'], ['pending', 'Wartet auf Unterschrift'], ['suspended', 'Blocked'], ['ended', 'Beendet / abgelaufen']]} />
        </Field>
      </div>
      {!list.data ? (
        <Spinner />
      ) : !list.data.length ? (
        <Empty>No mandates yet. Request an online mandate or record a signed paper mandate.</Empty>
      ) : (
        <div className="cr-list">
          {list.data.map((m: any) => (
            <Item key={m.id} onClick={() => setOpen(m.id)} side={<>{m.next_seq && <SeqBadge seq={m.next_seq} />} <MandateBadge m={m} /></>}>
              <strong>{m.contact?.name ?? m.holder ?? 'Contact'}</strong> <span className="muted small">{m.reference}</span>
              <div className="cr-sub">
                {m.scheme} · {m.kind === 'OOFF' ? 'one-off' : 'wiederkehrend'}
                {m.iban && ` · ${m.iban}`}
                {m.signed_at && ` · unterschrieben ${ymdDe(m.signed_at)}`}
                {m.status === 'pending' && !m.capture_url && ' · Link abgelaufen'}
              </div>
            </Item>
          ))}
        </div>
      )}
      {dialog === 'paper' && <PaperDialog onClose={() => setDialog('')} onSaved={(mid) => (setDialog(''), changed(), setOpen(mid))} />}
      {dialog === 'online' && <RequestDialog onClose={() => setDialog('')} onSaved={changed} />}
      {open && <MandateDialog id={open} onClose={() => setOpen('')} onChanged={changed} />}
    </Panel>
  );
}

function SettingsTab({ onSaved }: { onSaved: () => void }) {
  const { data, reload } = useLoad(() => api.get('/api/sepa/settings'), []);
  const [f, setF] = useState<any>(null);
  const [fee, setFee] = useState('');
  useEffect(() => {
    if (data) (setF(data.settings), setFee(euroText(data.settings.return_fee_cents)));
  }, [data]);
  if (!data || !f) return <Spinner />;
  const set = (k: string) => (v: unknown) => setF((x: any) => ({ ...x, [k]: v }));
  const save = async () => {
    const cents = fee.trim() ? parseEuro(fee) : 0;
    if (cents === null) return act(() => Promise.reject(new Error('Fee: Please enter an amount such as 3.50')));
    if (await act(() => api.put('/api/sepa/settings', { ...f, return_fee_cents: cents, prenotify_days: Number(f.prenotify_days), capture_days: Number(f.capture_days) }), 'Settings saved')) (reload(), onSaved());
  };
  const cr = data.creditor;
  return (
    <div className="cr-panels">
      <Panel title="Payee" sub="You can get the creditor ID free from the Deutsche Bundesbank (apply online)." tour="sepa-creditor">
        <Field label="Creditor identifier" hint="e.g. DE98ZZZ09999999999 – checked with check digits">
          <Input value={f.creditor_id} onChange={set('creditor_id')} spellCheck={false} maxLength={40} />
        </Field>
        <Field label="Payee name" hint={`Empty: ${cr.name || 'Name from invoice settings'}`}>
          <Input value={f.creditor_name} onChange={set('creditor_name')} maxLength={70} />
        </Field>
        <div className="row">
          <Field label="Your IBAN" hint={cr.iban && !f.iban ? `Empty: ${cr.iban} (invoice settings)` : 'The account that receives direct debits and pays transfers'}>
            <Input value={f.iban} onChange={set('iban')} spellCheck={false} />
          </Field>
          <Field label="Eigene BIC (optional)">
            <Input value={f.bic} onChange={set('bic')} spellCheck={false} maxLength={11} />
          </Field>
        </div>
        <Field label="Standard-Lastschriftart">
          <Select value={f.default_scheme} onChange={set('default_scheme')} options={[['CORE', 'Basislastschrift (CORE) – Verbraucher and Firmen'], ['B2B', 'Firmenlastschrift (B2B) – nur Firmen, kein Widerspruch']]} />
        </Field>
      </Panel>
      <Panel title="Advance notice" sub="Before each collection the customer learns the amount and date. Default is 14 days; shorter (at least 1 day) only if stated in the mandate – HyperLevel writes the notice period into the mandate text." tour="sepa-lead">
        <Field label="Vorlauf in Tagen">
          <Input type="number" min={1} max={60} value={f.prenotify_days} onChange={set('prenotify_days')} />
        </Field>
        <Check checked={f.prenotify_email} onChange={set('prenotify_email')} label="Email the advance notice when creating a run" />
        <Field label="Subject">
          <Input value={f.prenotify_subject} onChange={set('prenotify_subject')} />
        </Field>
        <Field label="Text" hint="Platzhalter: {{due_date}}, {{total}}, {{items}}, {{iban}} (maskiert), {{mandate_reference}}, {{creditor_id}}, {{creditor_name}}, {{contact.first_name}}, {{location.name}}">
          <Textarea value={f.prenotify_body} onChange={set('prenotify_body')} rows={10} />
        </Field>
      </Panel>
      <Panel title="Mandate and Dateien">
        <div className="row">
          <Field label="Mandate reference prefix" hint="e.g. M- → M-2026-000001">
            <Input value={f.mandate_prefix} onChange={set('mandate_prefix')} maxLength={12} />
          </Field>
          <Field label="Mandate link valid (days)">
            <Input type="number" min={1} max={365} value={f.capture_days} onChange={set('capture_days')} />
          </Field>
        </div>
        <Check checked={f.batch_booking} onChange={set('batch_booking')} label="Sammelbuchung: einen Betrag je Lauf auf dem Kontoauszug (sonst jede Lastschrift einzeln – leichter abzugleichen)" />
        <Field label="Suggested return fee (€)" hint="Pre-filled in the return dialog; only pass on real bank charges.">
          <Input value={fee} onChange={setFee} placeholder="0,00" inputMode="decimal" />
        </Field>
      </Panel>
      <div className="sepa-savebar">
        <button className="btn" onClick={save} data-tour="sepa-save">
          Save settings
        </button>
      </div>
    </div>
  );
}

export function Sepa({ tab: tabParam }: { tab?: string }) {
  const TABS: [string, string][] = [
    ['mandates', 'Mandate'],
    ['collect', 'Collection'],
    ['runs', 'Runs'],
    ['transfers', 'Bank transfers'],
    ['settings', 'Settings'],
  ];
  const [tab, setTab] = useState(TABS.some(([k]) => k === tabParam) ? tabParam! : 'mandates');
  const [openRun, setOpenRun] = useState('');
  const overview = useLoad(() => api.get('/api/sepa/overview'), []);
  const o = overview.data;
  return (
    <div className="cr sepa">
      <PageHead title="SEPA" sub="Collect direct debits with your own mandate and create transfer files – without a payment provider. Upload the files in online banking." />
      {o && (
        <SortableGrid id="sepa-stats" className="sepa-stats" data-tour="sepa-stats">
          <Stat label="Aktive Mandate" value={o.mandates.active} sub={o.mandates.pending ? `${o.mandates.pending} warten auf Unterschrift` : undefined} />
          <Stat label="Collectable" value={money(o.candidates.total_cents)} sub={`${o.candidates.count} invoices`} />
          <Stat label="Eingereicht, offen" value={money(o.submitted_open.total_cents)} sub={`${o.submitted_open.count} Lastschriften`} />
          <Stat label="Returns (30 days)" value={o.returns_30d.count} sub={o.returns_30d.count ? money(o.returns_30d.total_cents) : undefined} />
        </SortableGrid>
      )}
      {o && !o.ready && (
        <Callout tone="warn">
          <strong>Not ready for direct debits yet:</strong> {o.problems.join(' · ')}{' '}
          <button className="btn secondary small" onClick={() => setTab('settings')}>
            Go to settings
          </button>
        </Callout>
      )}
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'mandates' && <MandatesTab reloadOverview={overview.reload} />}
      {tab === 'collect' && <CollectTab onCreated={(id) => (overview.reload(), setOpenRun(id), setTab('runs'))} />}
      {tab === 'runs' && <RunsTab open={openRun} setOpen={setOpenRun} onChanged={overview.reload} />}
      {tab === 'transfers' && <TransfersTab />}
      {tab === 'settings' && <SettingsTab onSaved={overview.reload} />}
    </div>
  );
}

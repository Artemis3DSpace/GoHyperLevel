import { useEffect, useState } from 'react';
import { api, d, dt, money } from '../api';
import { Icon } from '../icons';
import { act, Badge, Check, confirmAsk, Empty, Field, Input, Modal, navigate, PageHead, pressable, Select, Spinner, Stat, Tabs, Textarea, toast, useLoad } from '../ui';
import { Disclaimer, EuroInput, FileButton, dlHref, euroText, germanDate, parseEuro, signedMoney, ymdLocal } from './boCommon';
import { AccountsTab, BankTab, ExportTab, ReportsTab, SettingsTab } from './AccountingMore';
import { SortableGrid } from '../sortable/Sortable';

/**
 * Buchhaltung light – Vorbereitung für den Steuerberater (docs/backoffice.md). Not certified software, no GoBD certification,
 * no ELSTER. Tabs: overview, receipts, journal, bank, reports, export & period lock, chart of accounts, settings.
 */

const TABS: [string, string][] = [
  ['overview', 'Overview'],
  ['receipts', 'Receipts'],
  ['entries', 'Bookings'],
  ['bank', 'Bank'],
  ['reports', 'Reports'],
  ['export', 'Export & lock'],
  ['accounts', 'Accounts'],
  ['settings', 'Settings'],
];

export function Accounting({ tab }: { tab?: string }) {
  const t = TABS.some(([k]) => k === tab) ? tab! : 'overview';
  const status = useLoad(() => api.get('/api/accounting/status'), []);
  const accounts = useLoad(() => (status.data?.enabled ? api.get('/api/accounting/accounts?active=1') : Promise.resolve([])), [status.data?.enabled]);
  const st = status.data;
  if (!st) return status.error ? <p style={{ color: 'var(--red)' }}>{status.error}</p> : <Spinner />;
  const reload = () => void status.reload();
  if (!st.enabled) return <Setup st={st} onDone={reload} />;
  const c = st.counts ?? {};
  const label = (k: string, l: string) => (k === 'receipts' && c.receipts_inbox ? `${l} (${c.receipts_inbox})` : k === 'bank' && c.bank_open ? `${l} (${c.bank_open})` : l);
  return (
    <>
      <PageHead title="Accounting" sub={`Light accounting, preparation for your tax adviser · ${st.standard.toUpperCase()}${st.vat_mode === 'small' ? ' · small-business VAT' : ''}`} />
      <Disclaimer compact={t !== 'overview'} text={st.disclaimer} />
      <Tabs tabs={TABS.map(([k, l]) => [k, label(k, l)])} value={t} onChange={(v) => navigate(`accounting/${v}`)} />
      <datalist id="acc-accounts">
        {(accounts.data ?? []).map((a: any) => (
          <option key={a.number} value={a.number}>
            {a.name}
          </option>
        ))}
      </datalist>
      {t === 'overview' && <Overview st={st} />}
      {t === 'receipts' && <Receipts accounts={accounts.data ?? []} onChange={reload} />}
      {t === 'entries' && <Entries accounts={accounts.data ?? []} lockedThrough={st.locked_through} />}
      {t === 'bank' && <BankTab accounts={accounts.data ?? []} onChange={reload} />}
      {t === 'reports' && <ReportsTab />}
      {t === 'export' && <ExportTab st={st} onChange={reload} />}
      {t === 'accounts' && <AccountsTab onChange={() => void accounts.reload()} />}
      {t === 'settings' && <SettingsTab onChange={reload} />}
    </>
  );
}

function Setup({ st, onDone }: { st: any; onDone: () => void }) {
  const [standard, setStandard] = useState('skr03');
  const [vat, setVat] = useState(st.invoice_small_business ? 'small' : 'regular');
  return (
    <>
      <PageHead title="Accounting" sub="Collect receipts, prepare bookings, reports and DATEV export for your tax adviser." />
      <Disclaimer text={st.disclaimer} />
      <div className="card" style={{ maxWidth: 620 }} data-tour="acc-setup">
        <h2>Set up accounting</h2>
        <p className="muted">
          Setup creates the chart of accounts. You can still switch it until the first booking. Invoices and payments from HyperLevel are then booked automatically (can be turned off in Settings).
        </p>
        <div className="grid2">
          <Field label="Chart of accounts" hint="Ask your tax adviser which chart they use. SKR03 is most common for small businesses.">
            <Select value={standard} onChange={setStandard} options={[['skr03', 'SKR03 (process structure)'], ['skr04', 'SKR04 (closing structure)']]} />
          </Field>
          <Field label="VAT" hint={st.invoice_small_business ? 'Invoice settings currently mark small-business VAT.' : undefined}>
            <Select value={vat} onChange={setVat} options={[['regular', 'Standard VAT (19% / 7%)'], ['small', 'Small-business VAT (§ 19 UStG)']]} />
          </Field>
        </div>
        <button className="btn" onClick={async () => (await act(() => api.post('/api/accounting/setup', { standard, vat_mode: vat }), 'Accounting set up')) && onDone()}>
          Set up
        </button>
      </div>
    </>
  );
}

// --- overview ---------------------------------------------------------------------------------------------------------------

function Overview({ st }: { st: any }) {
  const year = new Date().getFullYear();
  const sum = useLoad(() => api.get(`/api/accounting/summary?from=${year}-01-01&to=${year}-12-31`), []);
  const audit = useLoad(() => api.get('/api/accounting/audit?limit=12'), []);
  const [verify, setVerify] = useState<any>();
  const s = sum.data;
  const c = st.counts;
  return (
    <>
      <SortableGrid id="acc-stats" className="stats" data-tour="acc-stats">
        <Stat label={`Income ${year}`} value={money(s?.income_cents ?? 0)} sub="net, by booking date" />
        <Stat label={`Expenses ${year}`} value={money(s?.expenses_cents ?? 0)} />
        <Stat label="Result" value={signedMoney(s?.result_cents ?? 0)} sub={`${s?.entries ?? 0} bookings`} />
        <Stat label="Open receivables" value={money(s?.open_receivables_cents ?? 0)} />
        <Stat label="Open payables" value={money(s?.open_payables_cents ?? 0)} />
      </SortableGrid>
      <div className="row" style={{ marginBottom: 14 }}>
        <div className="card grow" data-tour="acc-todo">
          <h2>To do</h2>
          <ul className="bo-list">
            <li>
              <a href="#" onClick={(e) => (e.preventDefault(), navigate('accounting/receipts'))}>
                <Icon name="inbox" /> {c.receipts_inbox} {c.receipts_inbox === 1 ? 'receipt awaiting' : 'receipts awaiting'} review
              </a>
            </li>
            <li>
              <a href="#" onClick={(e) => (e.preventDefault(), navigate('accounting/bank'))}>
                <Icon name="bank" /> {c.bank_open} bank transactions without a booking
              </a>
            </li>
            <li>
              <Icon name="lock" /> Locked until: <strong>{st.locked_through ? `${st.locked_through.slice(5, 7)}/${st.locked_through.slice(0, 4)}` : 'nothing yet'}</strong>
            </li>
            <li>
              <Icon name="download" /> DATEV: {st.datev_ready ? 'adviser and client numbers are set' : 'adviser/client numbers still missing (Settings)'}
            </li>
          </ul>
        </div>
        <div className="card grow" data-tour="acc-verify">
          <h2>Integrity</h2>
          <p className="muted small">Bookings are immutable and chained (SHA-256). The check recomputes the chain and reports the first break.</p>
          <div className="row" style={{ alignItems: 'center' }}>
            <button className="btn secondary" onClick={async () => setVerify(await act(() => api.get('/api/accounting/verify')))}>
              <Icon name="ok" /> Check chain
            </button>
            <button className="btn secondary" title="Post invoices, payments and Stripe payouts if anything is missing" onClick={async () => (await act(() => api.post('/api/accounting/autopost/run'), 'Posted')) && (void sum.reload(), void audit.reload())}>
              <Icon name="refresh" /> Catch up automation
            </button>
          </div>
          {verify && (
            <p className={verify.ok ? 'bo-ok' : 'bo-bad'}>
              {verify.ok ? `OK: ${verify.checked} bookings and ${verify.documents} archived receipts checked.` : `Chain break at ${verify.broken_at}: ${verify.reason}`}
            </p>
          )}
        </div>
      </div>
      {!!s?.top_expenses?.length && (
        <div className="card" style={{ marginBottom: 14 }}>
          <h2>Largest expense types {year}</h2>
          <div className="bo-scroll"><table className="t">
            <tbody>
              {s.top_expenses.map((e: any) => (
                <tr key={e.account}>
                  <td className="mono">{e.account}</td>
                  <td>{e.name}</td>
                  <td className="num">{money(e.cents)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      )}
      <div className="card" data-tour="acc-audit">
        <h2>Change log</h2>
        <p className="muted small">Who did what when – immutable, never deleted.</p>
        {(audit.data ?? []).length ? (
          <div className="bo-scroll"><table className="t">
            <tbody>
              {(audit.data as any[]).map((a) => (
                <tr key={a.id}>
                  <td className="muted small" style={{ whiteSpace: 'nowrap' }}>{dt(a.at)}</td>
                  <td>{a.actor}</td>
                  <td>
                    <Badge>{a.action}</Badge>
                  </td>
                  <td className="muted">{a.detail}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : (
          <Empty>No entries yet.</Empty>
        )}
      </div>
    </>
  );
}

// --- receipts -------------------------------------------------------------------------------------------------------------

const R_STATUS: Record<string, [string, 'gray' | 'green' | 'red' | 'blue' | 'yellow']> = { inbox: ['New', 'blue'], review: ['To be checked', 'yellow'], booked: ['Booked', 'green'], discarded: ['Discarded', 'gray'] };
const METHOD: Record<string, string> = { xrechnung: 'E-invoice (read exactly)', zugferd: 'ZUGFeRD (read exactly)', ai: 'AI read – please check', manual: 'by hand' };

function Receipts({ accounts, onChange }: { accounts: any[]; onChange: () => void }) {
  const [filter, setFilter] = useState('open');
  const [open, setOpen] = useState<string>();
  const list = useLoad(() => api.get(`/api/accounting/receipts?status=${filter === 'all' ? '' : filter}`), [filter]);
  const rows: any[] = list.data ?? [];
  // The AI reads in the background: look again shortly after an upload.
  const later = () => setTimeout(() => void list.reload(), 3500);
  return (
    <>
      <div className="row" style={{ marginBottom: 12, alignItems: 'center' }}>
        <FileButton label="Upload receipt" accept="application/pdf,image/*,.xml,text/xml" multiple secondary={false} tour="acc-upload" onFile={async (f) => (await api.post('/api/accounting/receipts', { name: f.name, data: f.data }), void list.reload(), later(), onChange())} />
        <div className="tabs" style={{ margin: 0, border: 0 }} data-tour="acc-receipt-filter">
          {[['open', 'Open'], ['booked', 'Booked'], ['discarded', 'Discarded'], ['all', 'All']].map(([k, l]) => (
            <button key={k} className={k === filter ? 'on' : ''} onClick={() => setFilter(k)}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <p className="muted small">
        PDF, photo (including from phone), XRechnung or ZUGFeRD. Every file is archived with a checksum immediately and never altered. E-invoices are parsed exactly; photos and PDFs by AI (when an image-recognition connection is set up) – otherwise enter the values by hand.
      </p>
      {list.loading && !list.data ? (
        <Spinner />
      ) : rows.length ? (
        <div className="table-wrap" data-tour="acc-receipt-list">
          <table className="t">
            <thead>
              <tr>
                <th>Status</th>
                <th>Lieferant</th>
                <th>Rechnung</th>
                <th>Datum</th>
                <th className="num">Brutto</th>
                <th>Konto</th>
                <th>Eingang</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="click" {...pressable(() => setOpen(r.id))}>
                  <td>
                    <Badge tone={R_STATUS[r.status]?.[1]}>{R_STATUS[r.status]?.[0] ?? r.status}</Badge>
                  </td>
                  <td>
                    <strong>{r.supplier || <span className="muted">{r.doc_name}</span>}</strong>
                  </td>
                  <td>{r.invoice_no || '–'}</td>
                  <td>{germanDate(r.invoice_date)}</td>
                  <td className="num">{r.gross_cents === null ? '–' : money(r.gross_cents)}</td>
                  <td className="mono">{r.account || '–'}</td>
                  <td className="muted small">
                    {{ upload: 'Upload', mobile: 'Phone', email: 'Email' }[r.source as string] ?? r.source}, {d(r.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{filter === 'open' ? 'No offenen receipts – lade einen hoch or leite invoices per E-Mail weiter (Settings).' : 'Nothing found.'}</Empty>
      )}
      {open && <ReceiptEditor id={open} accounts={accounts} onClose={() => (setOpen(undefined), void list.reload(), onChange())} />}
    </>
  );
}

function ReceiptEditor({ id, accounts, onClose }: { id: string; accounts: any[]; onClose: () => void }) {
  const r = useLoad(() => api.get(`/api/accounting/receipts/${id}`), [id]);
  const [f, setF] = useState<any>();
  useEffect(() => {
    const x = r.data;
    if (x && !f)
      setF({
        supplier: x.supplier ?? '',
        invoice_no: x.invoice_no ?? '',
        invoice_date: x.invoice_date ?? '',
        due_date: x.due_date ?? '',
        net: euroText(x.net_cents),
        vat: euroText(x.vat_cents),
        gross: euroText(x.gross_cents),
        vat_rate: x.vat_rate === null || x.vat_rate === undefined ? '19' : String(x.vat_rate),
        reverse_charge: !!x.reverse_charge,
        credit_note: !!x.credit_note,
        account: x.account ?? '',
        payment: x.payment || 'open',
        note: x.note ?? '',
      });
  }, [r.data]);
  const x = r.data;
  if (!x || !f) return <Modal title="Receipt" onClose={onClose}>{r.error ? <p style={{ color: 'var(--red)' }}>{r.error}</p> : <Spinner />}</Modal>;
  const locked = x.status === 'booked' || x.status === 'discarded';
  const set = (k: string) => (v: any) => setF((s: any) => ({ ...s, [k]: v }));
  const body = () => ({
    supplier: f.supplier,
    invoice_no: f.invoice_no,
    invoice_date: f.invoice_date || null,
    due_date: f.due_date || null,
    net_cents: parseEuro(f.net),
    vat_cents: parseEuro(f.vat),
    gross_cents: parseEuro(f.gross),
    vat_rate: Number(f.vat_rate),
    reverse_charge: f.reverse_charge,
    credit_note: f.credit_note,
    account: f.account,
    payment: f.payment,
    note: f.note,
  });
  const save = () => act(() => api.patch(`/api/accounting/receipts/${id}`, body()));
  const ex = x.extraction ?? {};
  const accountName = accounts.find((a) => a.number === f.account)?.name;
  return (
    <Modal
      wide
      title={x.document?.name ?? 'Receipt'}
      onClose={onClose}
      footer={
        <>
          {!locked && (
            <button className="btn ghost danger-text" onClick={async () => confirmAsk('Discard receipt? The file stays archived.') && (await act(() => api.post(`/api/accounting/receipts/${id}/discard`, {}), 'Discarded')) && onClose()}>
              Verwerfen
            </button>
          )}
          <span style={{ flex: 1 }} />
          {!locked && (
            <>
              <button className="btn secondary" onClick={async () => (await save()) && toast('Saved')}>
                Speichern
              </button>
              <button
                className="btn"
                data-tour="acc-book"
                onClick={async () => {
                  if (!(await save())) return;
                  if (await act(() => api.post(`/api/accounting/receipts/${id}/book`, { account: f.account, payment: f.payment }), 'Booked')) onClose();
                }}
              >
                Buchen
              </button>
            </>
          )}
          {locked && <button className="btn secondary" onClick={onClose}>Close</button>}
        </>
      }
    >
      <div className="row" style={{ marginBottom: 10, alignItems: 'center' }}>
        <Badge tone={R_STATUS[x.status]?.[1]}>{R_STATUS[x.status]?.[0]}</Badge>
        {ex.method && <Badge tone={ex.method === 'ai' ? 'yellow' : 'green'}>{METHOD[ex.method] ?? ex.method}</Badge>}
        {x.document && (
          <a className="btn small secondary" href={dlHref(x.document.url)} target="_blank" rel="noreferrer">
            <Icon name="external" /> Original ansehen
          </a>
        )}
        {x.document?.sha256 && <span className="mono muted" title="SHA-256 der archivierten Datei">SHA-256 {x.document.sha256.slice(0, 16)}…</span>}
        {!locked && (
          <button className="btn small secondary" onClick={async () => (await act(() => api.post(`/api/accounting/receipts/${id}/extract`, { overwrite: true }))) && (setF(undefined), void r.reload())}>
            <Icon name="ai" /> Neu auslesen
          </button>
        )}
      </div>
      {(ex.warnings ?? []).map((w: string) => (
        <p key={w} className="bo-warn">{w}</p>
      ))}
      {ex.note && <p className="muted small">{ex.note}</p>}
      {x.entry && (
        <p className="bo-ok">
          Booked as {x.entry.number} on {germanDate(x.entry.date)}. To change it, reverse the booking under “Bookings”.
        </p>
      )}
      <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0 }}>
        <div className="grid2">
          <Field label="Supplier">
            <Input value={f.supplier} onChange={set('supplier')} />
          </Field>
          <Field label="Invoice number">
            <Input value={f.invoice_no} onChange={set('invoice_no')} />
          </Field>
          <Field label="Invoice date">
            <Input type="date" value={f.invoice_date} onChange={set('invoice_date')} />
          </Field>
          <Field label="Due on">
            <Input type="date" value={f.due_date} onChange={set('due_date')} />
          </Field>
        </div>
        <div className="grid3">
          <Field label="Netto (€)">
            <EuroInput value={f.net} onChange={set('net')} />
          </Field>
          <Field label="Steuer (€)">
            <EuroInput value={f.vat} onChange={set('vat')} />
          </Field>
          <Field label="Brutto (€)">
            <EuroInput value={f.gross} onChange={set('gross')} />
          </Field>
        </div>
        <div className="grid3">
          <Field label="Steuersatz">
            <Select value={f.vat_rate} onChange={set('vat_rate')} options={[['19', '19 %'], ['7', '7 %'], ['0', '0 % / ohne']]} />
          </Field>
          <Field label="Konto (Aufwand / Anlage)" hint={accountName}>
            <Input list="acc-accounts" value={f.account} onChange={set('account')} placeholder="z. B. 4980" />
          </Field>
          <Field label="Paid">
            <Select value={f.payment} onChange={set('payment')} options={[['open', 'Noch offen (Verbindlichkeit)'], ['bank', 'Per Bank'], ['cash', 'Bar (Kasse)'], ['private', 'Privat ausgelegt']]} />
          </Field>
        </div>
        <div className="row">
          <Check checked={f.reverse_charge} onChange={set('reverse_charge')} label="Reverse charge (§ 13b UStG) – amount is net; the recipient accounts for the tax" />
          <Check checked={f.credit_note} onChange={set('credit_note')} label="Gutschrift des Lieferanten" />
        </div>
        <Field label="Note">
          <Textarea value={f.note} onChange={set('note')} rows={2} />
        </Field>
      </fieldset>
    </Modal>
  );
}

// --- journal --------------------------------------------------------------------------------------------------------------

const SOURCES: Record<string, string> = { manual: 'By hand.', invoice: 'Invoice', payment: 'Payment', receipt: 'Receipt', bank: 'Bank', stripe: 'Stripe', opening: 'Opening', storno: 'Storno' };

function Entries({ accounts, lockedThrough }: { accounts: any[]; lockedThrough: string | null }) {
  const year = new Date().getFullYear();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState(`${year}-01-01`);
  const [to, setTo] = useState(`${year}-12-31`);
  const [source, setSource] = useState('');
  const [modal, setModal] = useState<{ kind: 'new' } | { kind: 'view' | 'storno'; entry: any }>();
  const qs = new URLSearchParams({ from, to, ...(q ? { q } : {}), ...(source ? { source } : {}), limit: '200' }).toString();
  const list = useLoad(() => api.get(`/api/accounting/entries?${qs}`), [qs]);
  const rows: any[] = list.data?.entries ?? [];
  const acc = (n: string) => accounts.find((a) => a.number === n)?.name ?? '';
  const done = () => (setModal(undefined), void list.reload());
  return (
    <>
      <div className="row" style={{ alignItems: 'flex-end', marginBottom: 8 }}>
        <div style={{ width: 200 }}>
          <Field label="Search">
            <Input value={q} onChange={setQ} placeholder="Text, Beleg, Nummer" />
          </Field>
        </div>
        <div style={{ width: 150 }}>
          <Field label="From">
            <Input type="date" value={from} onChange={setFrom} />
          </Field>
        </div>
        <div style={{ width: 150 }}>
          <Field label="To">
            <Input type="date" value={to} onChange={setTo} />
          </Field>
        </div>
        <div style={{ width: 150 }}>
          <Field label="Source">
            <Select value={source} onChange={setSource} placeholder="All" options={Object.entries(SOURCES).filter(([k]) => k !== 'storno')} />
          </Field>
        </div>
        <div style={{ marginLeft: 'auto', marginBottom: 12, display: 'flex', gap: 8 }}>
          <a className="btn secondary" data-tour="acc-journal-csv" href={dlHref('/api/accounting/reports/journal.csv', { from, to })}>
            <Icon name="download" /> Journal (CSV)
          </a>
          <button className="btn" data-tour="acc-new-entry" onClick={() => setModal({ kind: 'new' })}>
            Neue Buchung
          </button>
        </div>
      </div>
      {list.loading && !list.data ? (
        <Spinner />
      ) : rows.length ? (
        <div className="table-wrap" data-tour="acc-entries">
          <table className="t">
            <thead>
              <tr>
                <th>Nr.</th>
                <th>Datum</th>
                <th>Text</th>
                <th>Beleg</th>
                <th>Soll / Haben</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className="click" {...pressable(() => setModal({ kind: 'view', entry: e }))}>
                  <td className="mono">{e.number}</td>
                  <td>{germanDate(e.date)}</td>
                  <td>
                    <strong>{e.text}</strong>
                    <div className="muted small">
                      {SOURCES[e.source] ?? e.source}
                      {e.party_name ? ` · ${e.party_name}` : ''} {e.reverses_id && <Badge tone="purple">Storno</Badge>} {e.reversed_by && <Badge tone="red">storniert</Badge>}
                    </div>
                  </td>
                  <td>{e.doc_ref || '–'}</td>
                  <td className="small">
                    {e.lines.filter((l: any) => !l.is_tax).map((l: any, i: number) => (
                      <div key={i} className="mono" title={acc(l.account)}>
                        {l.side === 'S' ? 'S' : 'H'} {l.account} {money(l.cents)}
                      </div>
                    ))}
                  </td>
                  <td onClick={(ev) => ev.stopPropagation()}>
                    {!e.reversed_by && !e.reverses_id && (
                      <button className="btn small secondary" onClick={() => setModal({ kind: 'storno', entry: e })}>
                        Storno
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>Keine Buchungen im Zeitraum.</Empty>
      )}
      {list.data && list.data.total > rows.length && <p className="muted small">{rows.length} von {list.data.total} Buchungen – Zeitraum oder Suche eingrenzen.</p>}
      {modal?.kind === 'new' && <NewEntry accounts={accounts} lockedThrough={lockedThrough} onClose={() => setModal(undefined)} onDone={done} />}
      {modal?.kind === 'view' && <EntryView entry={modal.entry} accounts={accounts} onClose={() => setModal(undefined)} />}
      {modal?.kind === 'storno' && <StornoModal entry={modal.entry} onClose={() => setModal(undefined)} onDone={done} />}
    </>
  );
}

function NewEntry({ accounts, lockedThrough, onClose, onDone }: { accounts: any[]; lockedThrough: string | null; onClose: () => void; onDone: () => void }) {
  const codes = useLoad(() => api.get('/api/accounting/tax-codes'), []);
  const [f, setF] = useState({ date: ymdLocal(), text: '', doc_ref: '' });
  const [rows, setRows] = useState([{ debit: '', credit: '', amount: '', tax_code: 'none', text: '' }]);
  const upd = (i: number, k: string, v: string) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const name = (n: string) => accounts.find((a) => a.number === n)?.name ?? '';
  return (
    <Modal
      wide
      title="Neue Buchung"
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>Abbrechen</button>
          <button
            className="btn"
            onClick={async () => {
              const postings = rows.map((r) => ({ debit: r.debit, credit: r.credit, amount_cents: parseEuro(r.amount), tax_code: r.tax_code, text: r.text }));
              if (await act(() => api.post('/api/accounting/entries', { ...f, postings }), 'Booked')) onDone();
            }}
          >
            Buchen
          </button>
        </>
      }
    >
      <p className="muted small">
        A booking is immutable afterwards – fix mistakes with a reversal booking.{lockedThrough ? ` Locked through ${lockedThrough.slice(5, 7)}/${lockedThrough.slice(0, 4)}.` : ''}
      </p>
      <div className="grid3">
        <Field label="Buchungsdatum">
          <Input type="date" value={f.date} onChange={(v) => setF({ ...f, date: v })} />
        </Field>
        <Field label="Buchungstext">
          <Input value={f.text} onChange={(v) => setF({ ...f, text: v })} placeholder="z. B. office supplies" />
        </Field>
        <Field label="Belegnummer">
          <Input value={f.doc_ref} onChange={(v) => setF({ ...f, doc_ref: v })} />
        </Field>
      </div>
      <div className="table-wrap">
        <table className="t">
          <thead>
            <tr>
              <th>Soll</th>
              <th>Haben</th>
              <th>Betrag (€, brutto)</th>
              <th>Steuer</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>
                  <Input list="acc-accounts" value={r.debit} onChange={(v) => upd(i, 'debit', v)} placeholder="Account" />
                  <div className="muted small">{name(r.debit)}</div>
                </td>
                <td>
                  <Input list="acc-accounts" value={r.credit} onChange={(v) => upd(i, 'credit', v)} placeholder="Account" />
                  <div className="muted small">{name(r.credit)}</div>
                </td>
                <td>
                  <EuroInput value={r.amount} onChange={(v) => upd(i, 'amount', v)} />
                </td>
                <td>
                  <Select value={r.tax_code} onChange={(v) => upd(i, 'tax_code', v)} options={(codes.data ?? [{ code: 'none', label: 'ohne Steuer' }]).map((c: any) => [c.code, c.label] as [string, string])} />
                </td>
                <td>
                  {rows.length > 1 && (
                    <button className="icon-btn" aria-label="Remove row" onClick={() => setRows((x) => x.filter((_, j) => j !== i))}>
                      ✕
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="btn small secondary" style={{ marginTop: 8 }} onClick={() => setRows((r) => [...r, { debit: '', credit: '', amount: '', tax_code: 'none', text: '' }])}>
        + Zeile
      </button>
      <p className="muted small">
        Tax keys: for sales and input-VAT keys the amount is gross; tax is backed out onto the tax accounts (reverse charge: amount is net). The booking must balance – the system checks that.
      </p>
    </Modal>
  );
}

function EntryView({ entry, accounts, onClose }: { entry: any; accounts: any[]; onClose: () => void }) {
  const name = (n: string) => accounts.find((a) => a.number === n)?.name ?? '';
  return (
    <Modal wide title={`Buchung ${entry.number}`} onClose={onClose}>
      <div className="grid2">
        <p>
          <strong>{entry.text}</strong>
          <br />
          <span className="muted">{germanDate(entry.date)} · Beleg {entry.doc_ref || '–'} · {SOURCES[entry.source] ?? entry.source}</span>
        </p>
        <p className="small muted">
          {entry.reverses_id && <>Reversal of an earlier booking.<br /></>}
          {entry.reversed_by && <>Diese Buchung wurde storniert.<br /></>}
          Erfasst {dt(entry.created_at)}
        </p>
      </div>
      <table className="t">
        <thead>
          <tr>
            <th>Konto</th>
            <th className="num">Soll</th>
            <th className="num">Haben</th>
            <th>Steuer</th>
          </tr>
        </thead>
        <tbody>
          {entry.lines.map((l: any, i: number) => (
            <tr key={i}>
              <td>
                <span className="mono">{l.account}</span> {name(l.account)} {l.is_tax ? <Badge>Steuer</Badge> : null}
              </td>
              <td className="num">{l.side === 'S' ? money(l.cents) : ''}</td>
              <td className="num">{l.side === 'H' ? money(l.cents) : ''}</td>
              <td className="muted small">{l.tax_code !== 'none' ? l.tax_code : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {entry.document_id && (
        <p>
          <a href={dlHref(`/api/accounting/documents/${entry.document_id}`)} target="_blank" rel="noreferrer">
            <Icon name="external" /> Archivierter Beleg
          </a>
        </p>
      )}
      <p className="mono muted small" title="Every booking trägt the Hash the vorherigen – so fällt jede Änderung on.">
        Hash {entry.hash?.slice(0, 24)}… · vorher {entry.prev_hash ? `${entry.prev_hash.slice(0, 12)}…` : '–'}
      </p>
    </Modal>
  );
}

function StornoModal({ entry, onClose, onDone }: { entry: any; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(ymdLocal());
  return (
    <Modal
      title={`Buchung ${entry.number} stornieren`}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>Abbrechen</button>
          <button className="btn danger" onClick={async () => (await act(() => api.post(`/api/accounting/entries/${entry.id}/storno`, { reason, date }), 'Cancelled')) && onDone()}>
            Stornieren
          </button>
        </>
      }
    >
      <p>
        <strong>{entry.text}</strong> is not deleted: an offsetting entry is created (debit and credit swapped); both stay visible in the journal.
      </p>
      <Field label="Datum der Storno-Buchung" hint="In einem lockeden month is the not possible – then please in current month.">
        <Input type="date" value={date} onChange={setDate} />
      </Field>
      <Field label="Reason">
        <Input value={reason} onChange={setReason} placeholder="z. B. falsches Konto" />
      </Field>
    </Modal>
  );
}

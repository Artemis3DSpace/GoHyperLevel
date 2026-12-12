import { useState } from 'react';
import { Icon } from '../icons';
import { api } from '../api';
import { Badge, Check, CodeBox, Empty, Field, Input, Modal, Select, Spinner, Stat, Tabs, TagInput, act, confirmAsk, useLoad } from '../ui';
import { Callout, Item, Panel, openAuthed } from './CreatorKit';
import { Tl, dur, phoneText, useCanSettings } from './CallsKit';
import { SortableGrid } from '../sortable/Sortable';

/**
 * "Numbers": every number of the project with its label and where it leads (menu, group, person, forwarding, voicemail, AI); buying a
 * number from Twilio (search by country, type and area code; the German address and regulatory bundle are explained and chosen here;
 * nothing is bought without a confirmation); tracking numbers per campaign; pools of numbers for the website (dynamic number insertion)
 * with the snippet and the report "Calls by source". Docs: docs/telephony.md.
 */

const KIND: Record<string, string> = { main: 'Main number', tracking: 'Tracking number', pool: 'Pool number' };
const TYPES: [string, string][] = [
  ['local', 'Local number'],
  ['mobile', 'Mobile number'],
  ['toll_free', 'Toll-free'],
];

// --- one number ----------------------------------------------------------------------------------------------------------------

function NumberDialog({ n, reg, onClose, onSaved }: { n: any; reg: any; onClose: () => void; onSaved: () => void }) {
  const meta = useLoad(() => api.get('/api/telephony/ivr/meta'), []);
  const [s, setS] = useState({ label: n.label as string, kind: n.kind as string, pool_id: (n.pool_id ?? '') as string, source: n.source as string, medium: n.medium as string, campaign: n.campaign as string, route_kind: n.route_kind as string, route_id: n.route_id as string });
  const set = (p: Partial<typeof s>) => setS({ ...s, ...p });
  const save = async () => {
    const body: any = { label: s.label, kind: s.kind, route_kind: s.route_kind, route_id: s.route_kind === 'default' || s.route_kind === 'ai' ? '' : s.route_id };
    if (s.kind === 'pool') body.pool_id = s.pool_id;
    if (s.kind === 'tracking') Object.assign(body, { source: s.source, medium: s.medium, campaign: s.campaign });
    if (await act(() => api.patch(`/api/telephony/registry/${n.id}`, body), 'Saved')) {
      onSaved();
      onClose();
    }
  };
  const users: { id: string; name: string }[] = meta.data?.users ?? [];
  return (
    <Modal
      title={`Number ${phoneText(n.number)}`}
      onClose={onClose}
      footer={
        <button className="btn" onClick={save}>
          Save
        </button>
      }
    >
      <Field label="Name" hint="e.g. “Main number” or “Google ads autumn”.">
        <Input value={s.label} onChange={(v) => set({ label: v })} maxLength={80} />
      </Field>
      <Field label="Type" hint="A tracking number belongs to one campaign (flyer, ad). Pool numbers are swapped on the website per visitor.">
        <Select value={s.kind} onChange={(v) => set({ kind: v })} options={Object.entries(KIND)} />
      </Field>
      {s.kind === 'tracking' && (
        <div className="cr-form-row">
          <Field label="Source">
            <Input value={s.source} onChange={(v) => set({ source: v })} placeholder="e.g. google" />
          </Field>
          <Field label="Medium">
            <Input value={s.medium} onChange={(v) => set({ medium: v })} placeholder="e.g. cpc, flyer" />
          </Field>
          <Field label="Campaign">
            <Input value={s.campaign} onChange={(v) => set({ campaign: v })} placeholder="e.g. autumn-sale" />
          </Field>
        </div>
      )}
      {s.kind === 'pool' && (
        <Field label="Pool">
          <Select value={s.pool_id} onChange={(v) => set({ pool_id: v })} placeholder="— please choose —" options={reg.pools.map((p: any) => [p.id, p.name])} />
        </Field>
      )}
      <Field label="Where does a call to this number go?">
        <Select value={s.route_kind} onChange={(v) => set({ route_kind: v, route_id: '' })} options={reg.route_kinds.map((k: any) => [k.key, k.label])} />
      </Field>
      {s.route_kind === 'ivr' && <Select value={s.route_id} onChange={(v) => set({ route_id: v })} placeholder="— choose phone menu —" options={reg.flows.map((f: any) => [f.id, f.name])} />}
      {s.route_kind === 'group' && <Select value={s.route_id} onChange={(v) => set({ route_id: v })} placeholder="— choose group —" options={reg.groups.map((f: any) => [f.id, f.name])} />}
      {s.route_kind === 'user' && <Select value={s.route_id} onChange={(v) => set({ route_id: v })} placeholder="— choose person —" options={users.map((u) => [u.id, u.name])} />}
      {s.route_kind === 'forward' && <Input value={s.route_id} onChange={(v) => set({ route_id: v })} placeholder="+44…" />}
      {s.route_kind === 'voicemail' && <Input value={s.route_id} onChange={(v) => set({ route_id: v })} placeholder="Mailbox name, e.g. Sales" maxLength={80} />}
      {s.route_kind === 'default' && <p className="muted small">The normal flow: forward to your mobile and the browser phones during business hours, otherwise AI phone agent or voicemail.</p>}
      {s.route_kind === 'user' && <p className="muted small">Rings on this person’s browser phone. If it is not open, the normal flow takes over.</p>}
    </Modal>
  );
}

// --- buying --------------------------------------------------------------------------------------------------------------------

function BuyDialog({ reg, onClose, onBought }: { reg: any; onClose: () => void; onBought: () => void }) {
  const [q, setQ] = useState({ country: 'DE', type: 'local', area_code: '', contains: '' });
  const [res, setRes] = useState<any>(null);
  const [price, setPrice] = useState<any>(null);
  const [pick, setPick] = useState<any>(null);
  const [regu, setRegu] = useState<any>(null);
  const [f, setF] = useState({ label: '', kind: 'main', pool_id: '', source: '', medium: '', campaign: '', address_sid: '', bundle_sid: '', confirm: false });
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const search = async () => {
    setBusy(true);
    setPick(null);
    setRegu(null);
    const params = new URLSearchParams({ country: q.country.toUpperCase(), type: q.type, ...(q.area_code ? { area_code: q.area_code } : {}), ...(q.contains ? { contains: q.contains } : {}) });
    const r = await act(() => api.get(`/api/telephony/numbers/search?${params}`));
    if (r) {
      setRes(r);
      api.get(`/api/telephony/numbers/pricing?country=${q.country.toUpperCase()}`).then(setPrice).catch(() => setPrice(null));
    }
    setBusy(false);
  };
  const choose = async (n: any) => {
    setPick(n);
    const r = await act(() => api.get(`/api/telephony/regulatory?country=${n.country || q.country.toUpperCase()}&type=${q.type}`));
    if (r) {
      setRegu(r);
      // The only fitting address / approved bundle is preselected.
      const bundles = r.bundles.filter((b: any) => b.approved);
      setF((x) => ({ ...x, address_sid: r.addresses.length === 1 ? r.addresses[0].sid : x.address_sid, bundle_sid: bundles.length === 1 ? bundles[0].sid : x.bundle_sid }));
    }
  };
  const buy = async () => {
    setBusy(true);
    const r = await act(() => api.post('/api/telephony/numbers/buy', { phone_number: pick.phone_number, country: pick.country, type: q.type, price: price?.pricing?.prices?.[q.type] ? `${price.pricing.prices[q.type]} ${price.pricing.currency}/month` : '', ...f, confirm: true }), 'Number bought');
    setBusy(false);
    if (r) {
      onBought();
      onClose();
    }
  };
  const monthly = price?.pricing?.prices?.[q.type];
  const needs = res?.rule;
  return (
    <Modal title="Buy number" wide onClose={onClose}>
      <p className="muted small">The number is bought on your Twilio account and costs a monthly fee there. Nothing is bought until you explicitly confirm below.</p>
      <div className="cr-form-row">
        <Field label="Country" hint="Two letters, e.g. DE, AT, CH">
          <Input value={q.country} onChange={(v) => setQ({ ...q, country: v.toUpperCase().slice(0, 2) })} maxLength={2} />
        </Field>
        <Field label="Type">
          <Select value={q.type} onChange={(v) => setQ({ ...q, type: v })} options={TYPES} />
        </Field>
        <Field label="Area code" hint="e.g. 30 for Berlin">
          <Input value={q.area_code} onChange={(v) => setQ({ ...q, area_code: v.replace(/\D/g, '') })} inputMode="numeric" />
        </Field>
        <Field label="Contains digits" hint="Preferred digits, e.g. 777">
          <Input value={q.contains} onChange={(v) => setQ({ ...q, contains: v })} />
        </Field>
      </div>
      <button className="btn" onClick={search} disabled={busy || q.country.length !== 2} data-tour="number-search">
        <Icon name="search" size={14} /> Search numbers
      </button>
      {res && (
        <div style={{ marginTop: 14 }}>
          {needs && <Callout tone="warn">{needs.text}</Callout>}
          {res.numbers.length ? (
            <div className="tl-results" role="listbox" aria-label="Available numbers">
              {res.numbers.map((n: any) => (
                <button key={n.phone_number} type="button" role="option" aria-selected={pick?.phone_number === n.phone_number} className={`tl-result${pick?.phone_number === n.phone_number ? ' on' : ''}`} onClick={() => choose(n)}>
                  <span>
                    <span className="tl-num">{phoneText(n.phone_number)}</span> <span className="muted small">{[n.locality, n.region].filter(Boolean).join(', ')}</span>
                  </span>
                  <span className="cr-line">
                    {n.capabilities.voice && <Badge tone="green">Sprache</Badge>}
                    {n.capabilities.sms && <Badge>SMS</Badge>}
                    {n.beta && <Badge tone="yellow">Beta</Badge>}
                    {monthly && <span className="small">{monthly} {price.pricing.currency}/Monat</span>}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Empty>No numbers with these details. Leave out the area code or preferred digits.</Empty>
          )}
        </div>
      )}
      {pick && (
        <div style={{ marginTop: 8 }}>
          <h4 style={{ margin: '4px 0 8px' }}>
            {phoneText(pick.phone_number)} einrichten
          </h4>
          {!regu ? (
            <Spinner />
          ) : (
            <>
              {(regu.rule?.address || regu.addresses.length > 0) && (
                <Field label="Address" hint={regu.rule?.address && !regu.addresses.length ? 'This Twilio account has no address for this country yet.' : 'The address Twilio uses to prove this number.'}>
                  <Select value={f.address_sid} onChange={(v) => set({ address_sid: v })} placeholder="— none —" options={regu.addresses.map((a: any) => [a.sid, `${a.name || a.street}, ${a.postal_code} ${a.city}${a.verified ? '' : ' (not verified)'}`])} />
                </Field>
              )}
              {(regu.rule?.bundle || regu.bundles.length > 0) && (
                <Field label="Regulatory Bundle" hint={regu.bundles.some((b: any) => b.approved) ? 'Only approved bundles can buy numbers.' : 'There is no approved bundle yet – Twilio’s review usually takes a few working days.'}>
                  <Select value={f.bundle_sid} onChange={(v) => set({ bundle_sid: v })} placeholder="— none —" options={regu.bundles.map((b: any) => [b.sid, `${b.name || b.sid} – ${b.approved ? 'approved' : b.status}`])} />
                </Field>
              )}
              {regu.rule && !regu.ready && (
                <Callout tone="warn">
                  <p>Something is still missing in Twilio for this:</p>
                  <ul>
                    {regu.rule.address && !regu.addresses.length && <li>an address in country {regu.country}</li>}
                    {regu.rule.bundle && !regu.bundles.some((b: any) => b.approved) && <li>an approved Regulatory Bundle</li>}
                  </ul>
                  <p>
                    Create both in the Twilio console:{' '}
                    <a href={regu.console.addresses} target="_blank" rel="noreferrer noopener">
                      Addresses
                    </a>
                    {' · '}
                    <a href={regu.console.bundles} target="_blank" rel="noreferrer noopener">
                      Regulatory Bundles
                    </a>
                    . Then open this dialog again.
                  </p>
                </Callout>
              )}
              {regu.problems.length > 0 && <p className="cr-err">{regu.problems.join(' ')}</p>}
            </>
          )}
          <div className="cr-form-row">
            <Field label="Name">
              <Input value={f.label} onChange={(v) => set({ label: v })} maxLength={80} placeholder="e.g. Main number" />
            </Field>
            <Field label="Use">
              <Select value={f.kind} onChange={(v) => set({ kind: v })} options={Object.entries(KIND)} />
            </Field>
            {f.kind === 'pool' && (
              <Field label="Pool">
                <Select value={f.pool_id} onChange={(v) => set({ pool_id: v })} placeholder="— please choose —" options={reg.pools.map((p: any) => [p.id, p.name])} />
              </Field>
            )}
          </div>
          {f.kind === 'tracking' && (
            <div className="cr-form-row">
              <Field label="Source">
                <Input value={f.source} onChange={(v) => set({ source: v })} placeholder="google" />
              </Field>
              <Field label="Medium">
                <Input value={f.medium} onChange={(v) => set({ medium: v })} placeholder="cpc" />
              </Field>
              <Field label="Campaign">
                <Input value={f.campaign} onChange={(v) => set({ campaign: v })} placeholder="herbst-aktion" />
              </Field>
            </div>
          )}
          <Check checked={f.confirm} onChange={(v) => set({ confirm: v })} label={`I am buying ${phoneText(pick.phone_number)} on Twilio${monthly ? ` for ${monthly} ${price.pricing.currency} per month` : ' (monthly fee per Twilio price list)'}.`} />
          <p>
            <button className="btn" disabled={busy || !f.confirm || (f.kind === 'pool' && !f.pool_id)} onClick={buy} data-tour="number-buy">
              Buy number
            </button>
          </p>
        </div>
      )}
    </Modal>
  );
}

// --- pools (dynamic number insertion) -------------------------------------------------------------------------------------------

function PoolDialog({ initial, reg, onClose, onSaved }: { initial: any | null; reg: any; onClose: () => void; onSaved: () => void }) {
  const [p, setP] = useState<any>(() => (initial ? { ...initial } : { name: '', default_number: '', fallback_number: '', session_minutes: 30, attribution_minutes: 120, sources: [], on_funnels: true, exhausted: 'fallback', selector: '', enabled: true, numbers: [] }));
  const [ids, setIds] = useState<string[]>(() => (initial?.numbers ?? []).map((n: any) => n.id));
  const set = (x: any) => setP({ ...p, ...x });
  const free: any[] = reg.numbers;
  const save = async () => {
    const body = { name: p.name, enabled: p.enabled, default_number: p.default_number, fallback_number: p.fallback_number, session_minutes: p.session_minutes, attribution_minutes: p.attribution_minutes, sources: p.sources, on_funnels: p.on_funnels, exhausted: p.exhausted, selector: p.selector };
    const r = await act(() => (initial ? api.put(`/api/telephony/dni/pools/${initial.id}`, body) : api.post('/api/telephony/dni/pools', body)));
    if (!r) return;
    if (await act(() => api.put(`/api/telephony/dni/pools/${r.id}/numbers`, { number_ids: ids }), 'Saved')) {
      onSaved();
      onClose();
    }
  };
  return (
    <Modal
      title={initial ? `Pool: ${initial.name}` : 'New number pool'}
      wide
      onClose={onClose}
      footer={
        <button className="btn" disabled={!p.name.trim()} onClick={save}>
          Save
        </button>
      }
    >
      <p className="muted small">
        A pool swaps the phone number on your website by visitor source. When someone calls, the call is attributed to the campaign. With more numbers in the pool, more visitors can see their own number at once.
      </p>
      <div className="cr-form-row">
        <Field label="Name">
          <Input value={p.name} onChange={(v) => set({ name: v })} maxLength={80} placeholder="z. B. Website" />
        </Field>
        <Field label="Number as it appears on the website" hint="Written exactly as in the page text – it will be replaced.">
          <Input value={p.default_number} onChange={(v) => set({ default_number: v })} placeholder="030 123456" />
        </Field>
        <Field label="Fallback number" hint="When no pool slot is free (calls to it count as “no source”).">
          <Input value={p.fallback_number} onChange={(v) => set({ fallback_number: v })} placeholder="optional" />
        </Field>
      </div>
      <Field label="Only swap for these sources" hint="Empty = for all visitors with campaign or search-engine source. Examples: google/cpc, facebook, newsletter.">
        <TagInput value={p.sources} onChange={(v) => set({ sources: v })} placeholder="Source + Enter" />
      </Field>
      <div className="cr-form-row">
        <Field label="Visit lasts (minutes)" hint="How long a number belongs to a visitor.">
          <Input type="number" min={5} max={240} value={p.session_minutes} onChange={(v) => set({ session_minutes: Number(v) })} />
        </Field>
        <Field label="Still attribute call after (minutes)" hint="Who leaves the page and then calls.">
          <Input type="number" min={0} max={1440} value={p.attribution_minutes} onChange={(v) => set({ attribution_minutes: Number(v) })} />
        </Field>
        <Field label="When all numbers are taken">
          <Select value={p.exhausted} onChange={(v) => set({ exhausted: v })} options={[['fallback', 'Show fallback number'], ['oldest', 'Reuse oldest number']]} />
        </Field>
      </div>
      <Field label="Only in this area (CSS selector, optional)" hint="e.g. header or .contact – empty: the whole page.">
        <Input value={p.selector} onChange={(v) => set({ selector: v })} placeholder="optional" />
      </Field>
      <Check checked={p.on_funnels} onChange={(v) => set({ on_funnels: v })} label="on Funnel- and Landingpages dieses Projekts automatisch einbauen" />
      <Check checked={p.enabled} onChange={(v) => set({ enabled: v })} label="Pool is on" />
      <h4 style={{ margin: '14px 0 8px' }}>Numbers in the pool</h4>
      {free.length ? (
        <div className="cr-lines">
          {free.map((n: any) => (
            <Check key={n.id} checked={ids.includes(n.id)} onChange={(on) => setIds(on ? [...ids, n.id] : ids.filter((x) => x !== n.id))} label={<span><span className="tl-num">{phoneText(n.number)}</span> <span className="muted small">{n.label}</span></span>} />
          ))}
        </div>
      ) : (
        <p className="muted">No number yet. Buy numbers first (type “Pool number”).</p>
      )}
    </Modal>
  );
}

function Pools({ reg, reload }: { reg: any; reload: () => void }) {
  const list = useLoad(() => api.get<any[]>('/api/telephony/dni/pools'), []);
  const [edit, setEdit] = useState<any | 'new' | null>(null);
  const done = () => (void list.reload(), reload());
  if (!list.data) return <Spinner />;
  return (
    <>
      <Panel
        title="Pools for the website"
        sub="The website shows each visitor their own number by source. Calls are then matched to campaign, ad or search term."
        wide
        tour="dni-pools"
        actions={
          <button className="btn" onClick={() => setEdit('new')}>
            <Icon name="plus" size={14} /> New pool
          </button>
        }
      >
        {list.data.length ? (
          <div className="cr-list">
            {list.data.map((p) => (
              <Item
                key={p.id}
                onClick={() => setEdit(p)}
                side={
                  <>
                    {!p.enabled && <Badge>aus</Badge>}
                    <Badge tone="blue">{p.numbers.length} number{p.numbers.length === 1 ? '' : 's'}</Badge>
                    <button
                      className="icon-btn"
                      aria-label={`Delete ${p.name}`}
                      onClick={async (e) => {
                        e.stopPropagation();
                        if (confirmAsk(`Delete pool “${p.name}”? The numbers stay as tracking numbers.`) && (await act(() => api.del(`/api/telephony/dni/pools/${p.id}`), 'Deleted'))) done();
                      }}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </>
                }
              >
                <strong>{p.name}</strong>
                <div className="cr-sub">
                  Replaces “{p.default_number || '–'}” · {p.sessions_active} visits active · {p.calls_30d} calls (30 days)
                </div>
                <div className="cr-sub">
                  <CodeBox text={p.snippet} />
                </div>
              </Item>
            ))}
          </div>
        ) : (
          <Empty>No pool yet. Create one, buy pool numbers and put the snippet on your website.</Empty>
        )}
        <p className="muted small" style={{ marginTop: 10 }}>
          Put the snippet in the <code>&lt;head&gt;</code> of your website. On funnels and landing pages of this project it is built in automatically unless you turn that off above. Visitors without a campaign source still see the normal number.
        </p>
      </Panel>
      {edit && <PoolDialog initial={edit === 'new' ? null : edit} reg={reg} onClose={() => setEdit(null)} onSaved={done} />}
    </>
  );
}

// --- report --------------------------------------------------------------------------------------------------------------------

function Report() {
  const [group, setGroup] = useState('source');
  const rep = useLoad(() => api.get(`/api/telephony/tracking/report?group=${group}`), [group]);
  const d = rep.data;
  return (
    <Panel
      title="Calls by source"
      sub={d ? `${d.from} to ${d.to}` : 'Last 30 days'}
      wide
      tour="tracking-report"
      actions={
        <button className="btn secondary" onClick={() => openAuthed(`/api/telephony/tracking/report.csv?group=${group}`, 'anrufe-nach-quelle.csv')}>
          <Icon name="download" size={14} /> CSV
        </button>
      }
    >
      <Tabs
        tabs={[
          ['source', 'Source'],
          ['campaign', 'Campaign'],
          ['number', 'Number'],
        ]}
        value={group}
        onChange={setGroup}
      />
      {!d ? (
        <Spinner />
      ) : d.rows.length ? (
        <>
          <SortableGrid id="calls-numbers.stats" className="stats" style={{ margin: '12px 0' }}>
            <Stat label="Calls" value={d.totals.calls} sub={`${d.totals.answered} angenommen · ${d.totals.missed} verpasst`} />
            <Stat label="Visits with own number" value={d.totals.visits} />
          </SortableGrid>
          <div className="table-wrap">
            <table className="tl-report">
              <thead>
                <tr>
                  <th>{group === 'number' ? 'Number' : group === 'campaign' ? 'Quelle / Medium / Kampagne' : 'Source'}</th>
                  <th className="n">Calls</th>
                  <th className="n">Angenommen</th>
                  <th className="n">Verpasst</th>
                  <th className="n">Ø Dauer</th>
                  <th className="n">Callers</th>
                </tr>
              </thead>
              <tbody>
                {d.rows.map((r: any) => (
                  <tr key={r.key}>
                    <td>{r.label}</td>
                    <td className="n">{r.calls}</td>
                    <td className="n">{r.answered}</td>
                    <td className="n">{r.missed}</td>
                    <td className="n">{dur(r.avg_duration)}</td>
                    <td className="n">{r.callers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <Empty>No calls with a known source yet. They appear once someone dials a tracking or pool number.</Empty>
      )}
    </Panel>
  );
}

// --- page ----------------------------------------------------------------------------------------------------------------------

export function CallsNumbers() {
  const can = useCanSettings();
  const reg = useLoad(() => api.get('/api/telephony/registry'), []);
  const [edit, setEdit] = useState<any>(null);
  const [buy, setBuy] = useState(false);
  if (!can) return <Empty>Numbers are managed by the agency or members with settings access.</Empty>;
  if (!reg.data) return reg.error ? <Empty>{reg.error}</Empty> : <Spinner />;
  const r = reg.data;
  const release = async (n: any) => {
    if (!confirmAsk(`Return ${phoneText(n.number)} to Twilio? The number cannot be recovered afterwards.`)) return;
    if (await act(() => api.post(`/api/telephony/numbers/${n.id}/release`, { confirm: true }), 'Number released')) void reg.reload();
  };
  return (
    <Tl name="numbers">
      {!r.ready && (
        <Callout tone="warn">
          Telephony is not set up yet. Enter Account SID and Auth Token first (Settings → Telephony), then you can buy and assign numbers.
        </Callout>
      )}
      <div className="cr-panels">
        <Panel
          title="Phone numbers"
          sub="Every number leads into a phone menu, to a group, a person or the phone – or into the normal flow."
          wide
          tour="number-list"
          actions={
            <button className="btn" onClick={() => setBuy(true)} disabled={!r.ready}>
              <Icon name="plus" size={14} /> Buy number
            </button>
          }
        >
          {r.numbers.length ? (
            <div className="cr-list">
              {r.numbers.map((n: any) => (
                <Item
                  key={n.id}
                  onClick={() => setEdit(n)}
                  side={
                    <>
                      <Badge tone={n.kind === 'main' ? 'blue' : 'purple'}>{KIND[n.kind] ?? n.kind}</Badge>
                      {n.calls_30d > 0 && <Badge>{n.calls_30d} calls / 30 days</Badge>}
                      {n.managed && (
                        <button className="icon-btn" aria-label={`Release ${n.number}`} title="Return to Twilio" onClick={(e) => (e.stopPropagation(), void release(n))}>
                          <Icon name="trash" size={16} />
                        </button>
                      )}
                    </>
                  }
                >
                  <span className="tl-num">{phoneText(n.number)}</span> {n.label && <span className="muted">{n.label}</span>}
                  <div className="cr-sub">
                    {n.route_kind === 'default' ? 'Normal flow' : `${r.route_kinds.find((k: any) => k.key === n.route_kind)?.label ?? n.route_kind}${n.route_label ? `: ${n.route_label}` : ''}`}
                    {n.kind === 'tracking' && (n.source || n.campaign) && ` · Kampagne ${[n.source, n.medium, n.campaign].filter(Boolean).join(' / ')}`}
                    {n.price && ` · ${n.price}`}
                  </div>
                </Item>
              ))}
            </div>
          ) : (
            <Empty>No number yet. Enter your Twilio numbers in telephony settings or buy one here.</Empty>
          )}
          {r.released.length > 0 && (
            <p className="muted small" style={{ marginTop: 10 }}>
              Released: {r.released.map((n: any) => phoneText(n.number)).join(', ')}
            </p>
          )}
        </Panel>
        <Pools reg={r} reload={() => void reg.reload()} />
        <Report />
      </div>
      {edit && <NumberDialog n={edit} reg={r} onClose={() => setEdit(null)} onSaved={() => void reg.reload()} />}
      {buy && <BuyDialog reg={r} onClose={() => setBuy(false)} onBought={() => void reg.reload()} />}
    </Tl>
  );
}

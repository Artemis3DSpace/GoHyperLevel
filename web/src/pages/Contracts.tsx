import { useEffect, useState } from 'react';
import { api, d, name } from '../api';
import { Slot } from '../slots';
import { act, Badge, CodeBox, confirmAsk, Empty, Field, Input, Link, Modal, navigate, PageHead, pressable, Select, Spinner, Tabs, Textarea, toast, useLoad } from '../ui';

const STATUS: Record<string, [string, any]> = {
  draft: ['Draft', 'gray'],
  sent: ['sent', 'yellow'],
  viewed: ['opened', 'blue'],
  signed: ['signed', 'green'],
  declined: ['rejected', 'red'],
  void: ['cancelled', 'red'],
};

const STARTER = `# Service agreement

between **{{location.name}}** (supplier) and **{{contact.full_name}}**{{contact.company| }} (client).

## 1. Services
- Build a website with up to 5 pages
- Set up a contact form and appointment booking

## 2. Fees
The fee is €1,490 plus VAT. 50% is due on commissioning; the rest on acceptance.

## 3. Term
The agreement starts on signature and ends on acceptance of the services.

Place, date: ________________`;

export function Contracts() {
  const [kind, setKind] = useState('contract');
  const list = useLoad(() => api.get<any[]>(`/api/contracts?kind=${kind}`), [kind]);
  const templates = useLoad(() => api.get<any[]>('/api/contracts?kind=template'), []);
  const [modal, setModal] = useState(false);
  return (
    <>
      <PageHead title="Contracts" sub="Collect online signatures – with checksum and audit trail">
        <button
          className="btn"
          data-tour="contracts-new"
          onClick={async () => {
            if (kind === 'template') {
              const r = await act(() => api.post('/api/contracts', { kind: 'template', title: 'New template', content: STARTER }));
              if (r) navigate(`contracts/${r.id}`);
            } else setModal(true);
          }}
        >
          + {kind === 'template' ? 'Template' : 'Contract'}
        </button>
      </PageHead>
      <Tabs tabs={[['contract', 'Contracts'], ['template', 'Templates']]} value={kind} onChange={setKind} />
      {!list.data ? (
        <Spinner />
      ) : list.data.length ? (
        <div className="table-wrap" data-tour="contracts-list">
          <table className="t">
            <thead>
              <tr>
                <th>Titel</th>
                {kind === 'contract' && <th>Kunde</th>}
                {kind === 'contract' && <th>Status</th>}
                <th>Changed</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((c) => (
                <tr key={c.id} className="click" {...pressable(() => navigate(`contracts/${c.id}`))}>
                  <td>
                    <strong>{c.title}</strong>
                  </td>
                  {kind === 'contract' && <td>{c.contact_id ? name(c) : <span className="muted">–</span>}</td>}
                  {kind === 'contract' && (
                    <td>
                      <Badge tone={STATUS[c.status]?.[1]}>{STATUS[c.status]?.[0] ?? c.status}</Badge>
                    </td>
                  )}
                  <td className="muted">{d(c.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{kind === 'template' ? 'No templates yet – e.g. website contract, maintenance contract, DPA.' : 'No contracts.'}</Empty>
      )}
      {modal && <NewContract templates={templates.data ?? []} onClose={() => setModal(false)} />}
    </>
  );
}

function NewContract({ templates, onClose }: { templates: any[]; onClose: () => void }) {
  const [tpl, setTpl] = useState('');
  return (
    <Modal
      title="New contract"
      onClose={onClose}
      footer={
        <button
          className="btn"
          onClick={async () => {
            const r = await act(() => api.post('/api/contracts', tpl ? { template_id: tpl } : { title: 'Contract', content: STARTER }));
            if (r) navigate(`contracts/${r.id}`);
          }}
        >
          Anlegen
        </button>
      }
    >
      <Field label="Template">
        <Select value={tpl} onChange={setTpl} placeholder="Sample contract" options={templates.map((t) => [t.id, t.title])} />
      </Field>
    </Modal>
  );
}

function ContactPick({ value, onChange, disabled }: { value: string | null; onChange: (id: string | null) => void; disabled?: boolean }) {
  const [contact, setContact] = useState<any>();
  const [q, setQ] = useState('');
  const [found, setFound] = useState<any[]>([]);
  useEffect(() => {
    if (value) api.get(`/api/contacts/${value}`).then(setContact).catch(() => {});
    else setContact(undefined);
  }, [value]);
  useEffect(() => {
    if (!q) return setFound([]);
    const t = setTimeout(() => api.get(`/api/contacts?q=${encodeURIComponent(q)}&limit=6`).then((r) => setFound(r.contacts)), 200);
    return () => clearTimeout(t);
  }, [q]);
  if (value && contact)
    return (
      <div>
        <Link to={`contacts/${contact.id}`}>{contact.name || name(contact)}</Link> <span className="muted">{contact.email}</span>{' '}
        {!disabled && (
          <a href="#" onClick={(e) => (e.preventDefault(), onChange(null))}>
            Change
          </a>
        )}
      </div>
    );
  return (
    <>
      <Input value={q} onChange={setQ} placeholder="Search contacts…" />
      {found.map((c) => (
        <a key={c.id} href="#" style={{ display: 'block' }} onClick={(e) => (e.preventDefault(), onChange(c.id), setQ(''))}>
          {name(c)} <span className="muted">{c.email}</span>
        </a>
      ))}
    </>
  );
}

export function ContractEditor({ id }: { id: string }) {
  const c = useLoad(() => api.get<any>(`/api/contracts/${id}`), [id]);
  const [send, setSend] = useState(false);
  if (!c.data) return <Spinner />;
  const v = c.data;
  const template = v.kind === 'template';
  const locked = v.status !== 'draft';
  const set = (p: any) => c.setData({ ...v, ...p });
  const save = () => act(() => api.patch(`/api/contracts/${v.id}`, { title: v.title, content: v.content, contact_id: v.contact_id }), 'Saved');
  return (
    <>
      <PageHead title={v.title} sub={<Link to="contracts">← {template ? 'Templates' : 'Contracts'}</Link>}>
        {!template && <Badge tone={STATUS[v.status]?.[1]}>{STATUS[v.status]?.[0]}</Badge>}
        {!locked && (
          <button className="btn secondary" onClick={save}>
            Save
          </button>
        )}
        {!template && ['draft', 'sent', 'viewed'].includes(v.status) && (
          <button className="btn" onClick={async () => (locked || (await save())) && setSend(true)}>
            {v.status === 'draft' ? 'Send' : 'Send again'}
          </button>
        )}
        {!template && v.status !== 'draft' && (
          <a className="btn secondary" href={v.url} target="_blank" rel="noreferrer">
            Ansehen
          </a>
        )}
        {!template && ['sent', 'viewed'].includes(v.status) && (
          <button className="btn ghost" onClick={async () => confirmAsk('Cancel this contract? The link will stop working.') && (await act(() => api.patch(`/api/contracts/${v.id}`, { status: 'void' }))) && c.reload()}>
            Cancel
          </button>
        )}
        {(template || ['draft', 'void'].includes(v.status)) && (
          <button className="btn ghost" onClick={async () => confirmAsk('Delete?') && (await act(() => api.del(`/api/contracts/${v.id}`))) && navigate('contracts')}>
            Delete
          </button>
        )}
      </PageHead>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="card" style={{ flex: '2 1 480px' }}>
          <Field label="Title">
            <Input value={v.title} onChange={(x) => set({ title: x })} disabled={locked} />
          </Field>
          {!template && (
            <Field label="Unterzeichner (Kontakt)">
              <ContactPick value={v.contact_id} onChange={(x) => set({ contact_id: x })} disabled={locked} />
            </Field>
          )}
          <Field label="Contract text" hint="# Heading · - list · **bold** · placeholders such as {{contact.full_name}}, {{contact.company}}, {{location.name}} are filled in when sending.">
            <Textarea className="mono" value={v.content} onChange={(x) => set({ content: x })} rows={22} disabled={locked} />
          </Field>
        </div>
        {!template && (
          <div className="card" style={{ flex: '1 1 260px' }}>
            <h2>Status</h2>
            {v.status === 'signed' ? (
              <>
                <img src={v.signature} alt="Signature" style={{ maxWidth: '100%', background: '#fff', borderRadius: 8 }} />
                <div dangerouslySetInnerHTML={{ __html: v.audit }} />
              </>
            ) : v.status === 'declined' ? (
              <>
                <p>Abgelehnt am {d(v.signed_at)}.</p>
                {v.decline_reason && <p className="muted">„{v.decline_reason}“</p>}
              </>
            ) : v.status === 'draft' ? (
              <p className="muted">Not sent yet. After sending, the text is locked – further changes need a new contract.</p>
            ) : (
              <>
                <p>Sent on {d(v.sent_at)}{v.viewed_at ? `, opened on ${d(v.viewed_at)}` : ', not opened yet'}.</p>
                <Field label="Link zum Unterschreiben">
                  <CodeBox text={v.url} />
                </Field>
              </>
            )}
          </div>
        )}
        {!template && <Slot name="contract.signers" contract={v} onChanged={c.reload} />}
      </div>
      {send && (
        <SendContract
          contract={v}
          onClose={() => setSend(false)}
          onSent={() => {
            setSend(false);
            c.reload();
          }}
        />
      )}
    </>
  );
}

function SendContract({ contract, onClose, onSent }: { contract: any; onClose: () => void; onSent: () => void }) {
  const [channel, setChannel] = useState('email');
  const [subject, setSubject] = useState('Bitte unterschreiben: {{contract.title}}');
  const [body, setBody] = useState('Hello {{contact.first_name|}},\n\nhere is the contract “{{contract.title}}” to read and sign:\n{{contract.url}}\n\nKind regards\n{{location.name}}');
  return (
    <Modal
      title="Send contract"
      onClose={onClose}
      footer={
        <button
          className="btn"
          onClick={async () => {
            const r = await act(() => api.post(`/api/contracts/${contract.id}/send`, { channel, subject, body }));
            if (r) {
              toast(r.message?.status === 'failed' ? `Nicht gesendet: ${r.message.error}` : 'Sent');
              onSent();
            }
          }}
        >
          Senden
        </button>
      }
    >
      <Tabs tabs={[['email', 'Email'], ['sms', 'SMS']]} value={channel} onChange={setChannel} />
      {channel === 'email' && (
        <Field label="Subject">
          <Input value={subject} onChange={setSubject} />
        </Field>
      )}
      <Field label="Nachricht ({{contract.url}} = Link)">
        <Textarea value={body} onChange={setBody} rows={7} />
      </Field>
    </Modal>
  );
}

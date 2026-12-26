import { useState } from 'react';
import { api } from '../api';
import { Badge, Empty, Field, Input, Link, PageHead, Spinner, act, useLoad } from '../ui';
import { errorText, type GtmRecord } from './GtmKit';

interface SmartListRow {
  id: string;
  name: string;
  visibility: string;
  filter: Record<string, any>;
  can_edit: boolean;
  mine?: boolean;
  owner_name?: string;
}

export function GtmLists() {
  const lists = useLoad<SmartListRow[]>(() => api.get('/api/smart-lists'), []);
  const [selected, setSelected] = useState('');
  const [members, setMembers] = useState<{ total: number; contacts: GtmRecord[] } | null>(null);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const rows = Array.isArray(lists.data) ? lists.data : [];
  const openList = async (id: string) => {
    setSelected(id);
    setMembers(null);
    setMembersError('');
    if (!id) return;
    setMembersLoading(true);
    try {
      const res = await api.get<any>(`/api/smart-lists/${encodeURIComponent(id)}/contacts?limit=50`);
      setMembers({ total: Number(res?.total ?? 0), contacts: Array.isArray(res?.contacts) ? res.contacts : [] });
    } catch (e) {
      setMembersError(errorText(e));
    } finally {
      setMembersLoading(false);
    }
  };
  const create = async () => {
    if (!name.trim()) return;
    setCreating(true);
    setCreateError('');
    const membershipTag = tag.trim() || `List: ${name.trim()}`.slice(0, 90);
    try {
      const created = await act(() => api.post<SmartListRow>('/api/smart-lists', { name: name.trim(), filter: { tags: [membershipTag] }, visibility: 'shared' }), 'List created');
      if (created) {
        setName('');
        setTag('');
        await lists.reload();
        await openList(created.id);
      }
    } catch (e) {
      setCreateError(errorText(e));
    } finally {
      setCreating(false);
    }
  };
  const selectedList = rows.find((l) => l.id === selected) || null;

  return (
    <div className="page" style={{ maxWidth: 1050 }}>
      <PageHead
        title="Lists"
        sub="Existing GoHyperLevel smart lists. Save enriched people to a list from Find people, a person profile or Data enrichment."
      >
        <Link to="find-people" className="btn">Find people</Link>
      </PageHead>

      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Create a list</h2>
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="List name">
            <Input value={name} onChange={setName} placeholder="e.g. Q1 fintech leads" />
          </Field>
          <Field label="Membership tag (optional)" hint="Lists use contact tags. Leave empty to create a tag from the list name.">
            <Input value={tag} onChange={setTag} placeholder="e.g. q1-fintech" />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <button type="button" className="btn" disabled={!name.trim() || creating} onClick={() => void create()}>
            {creating ? 'Creating…' : 'Create list'}
          </button>
          {createError ? <span role="alert" className="small">{createError}</span> : null}
        </div>
      </section>

      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="row" style={{ justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0 }}>Existing lists</h2>
            <p className="muted small" style={{ margin: '4px 0 0' }}>Shared and private smart lists visible to your login.</p>
          </div>
          <button type="button" className="btn secondary small" disabled={lists.loading} onClick={() => void lists.reload()}>
            {lists.loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
        {lists.error ? <p role="alert" style={{ marginTop: 12 }}>{lists.error}</p> : null}
        {lists.loading && !lists.data ? <div style={{ marginTop: 12 }}><Spinner /></div> : null}
        {!lists.loading && !lists.error && rows.length === 0 ? (
          <Empty>No lists yet. Create one above, then save an enriched person to it.</Empty>
        ) : null}
        {rows.length > 0 ? (
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>List</th>
                  <th>Visibility</th>
                  <th>Filter</th>
                  <th>Access</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id}>
                    <td><strong>{l.name}</strong></td>
                    <td><Badge tone={l.visibility === 'private' ? 'yellow' : 'gray'}>{l.visibility || 'shared'}</Badge></td>
                    <td className="small muted">
                      {l.filter && Object.keys(l.filter).length
                        ? Object.entries(l.filter)
                            .filter(([, v]) => v !== '' && v !== undefined && v !== null && !(Array.isArray(v) && !v.length))
                            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : JSON.stringify(v)}`)
                            .join(' · ')
                        : 'No filter'}
                    </td>
                    <td className="small">{l.can_edit ? 'Editable' : 'Read only'}</td>
                    <td>
                      <button type="button" className="btn secondary small" onClick={() => void openList(l.id)}>
                        View contacts
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {selectedList ? (
        <section className="card" style={{ padding: 16 }}>
          <div className="row" style={{ justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>{selectedList.name}</h2>
            <button type="button" className="btn secondary small" onClick={() => { setSelected(''); setMembers(null); }}>Close</button>
          </div>
          {membersLoading ? <div style={{ marginTop: 12 }}><Spinner /></div> : null}
          {membersError ? <p role="alert" style={{ marginTop: 12 }}>{membersError}</p> : null}
          {members && !membersLoading ? (
            <>
              <p className="muted small" style={{ marginTop: 8 }}>{members.total} contact(s) in this list (showing up to 50).</p>
              {members.contacts.length === 0 ? <Empty>This list has no contacts yet. Save an enriched person to it.</Empty> : (
                <div className="table-wrap" style={{ marginTop: 8 }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Company</th>
                        <th>Source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.contacts.map((c) => (
                        <tr key={c.id}>
                          <td><Link to={`contacts/${encodeURIComponent(c.id)}`}>{c.name || c.email || c.id}</Link></td>
                          <td>{c.email || '—'}</td>
                          <td>{c.company || '—'}</td>
                          <td className="small muted">{c.source || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

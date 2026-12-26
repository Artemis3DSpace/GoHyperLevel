import { useMemo, useState } from 'react';
import { api } from '../api';
import { Badge, Empty, Field, Input, Link, Modal, PageHead, Spinner, act, useLoad } from '../ui';
import { CrmDataTable, CrmKpiStrip, type CrmColumn } from '../components/crm-templates/CrmDataTable';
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
  const [selected, setSelected] = useState<SmartListRow | null>(null);
  const [members, setMembers] = useState<{ total: number; contacts: GtmRecord[] } | null>(null);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [creating, setCreating] = useState(false);

  const rows = Array.isArray(lists.data) ? lists.data : [];

  const openList = async (row: SmartListRow) => {
    setSelected(row);
    setMembers(null);
    setMembersError('');
    setMembersLoading(true);
    try {
      const res = await api.get<any>(`/api/smart-lists/${encodeURIComponent(row.id)}/contacts?limit=50`);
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
    const membershipTag = tag.trim() || `List: ${name.trim()}`.slice(0, 90);
    try {
      const created = await act(
        () => api.post<SmartListRow>('/api/smart-lists', { name: name.trim(), filter: { tags: [membershipTag] }, visibility: 'shared' }),
        'List created',
      );
      if (created) {
        setName('');
        setTag('');
        setCreateOpen(false);
        lists.reload();
        openList(created);
      }
    } finally {
      setCreating(false);
    }
  };

  const bulkDelete = async (targets: SmartListRow[]) => {
    await act(async () => {
      await Promise.all(targets.map((r) => api.del(`/api/smart-lists/${encodeURIComponent(r.id)}`)));
    }, `Deleted ${targets.length} list(s)`);
    if (selected && targets.some((t) => t.id === selected.id)) {
      setSelected(null);
      setMembers(null);
    }
    lists.reload();
  };

  const columns: CrmColumn<SmartListRow>[] = useMemo(
    () => [
      {
        id: 'name',
        label: 'List name',
        accessor: (r) => r.name,
        render: (r) => <strong>{r.name}</strong>,
      },
      {
        id: 'visibility',
        label: 'Visibility',
        accessor: (r) => r.visibility || 'shared',
        render: (r) => <Badge tone={r.visibility === 'private' ? 'gray' : 'green'}>{r.visibility || 'shared'}</Badge>,
      },
      {
        id: 'tags',
        label: 'Membership filter',
        accessor: (r) => (Array.isArray(r.filter?.tags) ? r.filter.tags.join(', ') : JSON.stringify(r.filter || {})),
      },
      {
        id: 'owner',
        label: 'Owner',
        accessor: (r) => r.owner_name || (r.mine ? 'You' : 'Workspace'),
      },
    ],
    [],
  );

  return (
    <div className="page crm-tpl-page">
      <PageHead title="Lists" sub="Open Mercato table template preserving Artemis Fusion Smart Lists and CRM contact membership.">
        <button type="button" className="btn small" onClick={() => setCreateOpen(true)}>
            New list
          </button>
      </PageHead>

      <CrmKpiStrip
        cards={[
          { label: 'Total lists', value: rows.length, subtitle: 'Backed by PostgreSQL smart_lists' },
          { label: 'Shared lists', value: rows.filter((r) => r.visibility !== 'private').length, subtitle: 'Visible to workspace team' },
          { label: 'Selected list members', value: members ? members.total : '—', subtitle: selected ? selected.name : 'Click a list row to inspect' },
        ]}
      />

      {lists.loading ? (
        <Spinner />
      ) : (
        <CrmDataTable
          tableId="gtm-lists"
          title="Smart lists"
          rows={rows}
          columns={columns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search lists or tags…"
          exportFilename="artemis-smart-lists.csv"
          onRefresh={() => lists.reload()}
          onRowClick={openList}
          quickFilters={[
            { id: 'shared', label: 'Shared', predicate: (r) => r.visibility !== 'private' },
            { id: 'private', label: 'Private', predicate: (r) => r.visibility === 'private' },
          ]}
          bulkActions={[
            { id: 'delete', label: 'Delete lists', tone: 'danger', onRun: bulkDelete },
          ]}
          rowActions={(r) => (
            <button type="button" className="btn secondary small" onClick={() => openList(r)}>
              View members
            </button>
          )}
        />
      )}

      {selected ? (
        <section className="card" style={{ padding: 16, marginTop: 16 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0 }}>{selected.name} — Members</h3>
              <div className="muted small">{members ? `${members.total} matching contact(s)` : 'Loading…'}</div>
            </div>
            <button type="button" className="btn ghost small" onClick={() => setSelected(null)}>Close</button>
          </div>
          {membersLoading ? <Spinner /> : null}
          {membersError ? <p className="small" role="alert">{membersError}</p> : null}
          {members && members.contacts.length === 0 ? (
            <Empty>No contacts match this list yet. Save people from <Link to="find-people">Find people</Link>.</Empty>
          ) : null}
          {members && members.contacts.length > 0 ? (
            <CrmDataTable
              tableId="gtm-list-members"
              title="Contacts in list"
              rows={members.contacts}
              rowKey={(c) => c.id || c.email || Math.random().toString(36)}
              columns={[
                {
                  id: 'name',
                  label: 'Contact',
                  accessor: (c) => [c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || 'Contact',
                  render: (c) => (
                    <Link to={`prospecting/people/${encodeURIComponent(c.id || '')}`}>
                      <strong>{[c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || 'Contact'}</strong>
                    </Link>
                  ),
                },
                { id: 'email', label: 'Email', accessor: (c) => c.email || '' },
                { id: 'company', label: 'Company', accessor: (c) => c.company || '' },
              ]}
            />
          ) : null}
        </section>
      ) : null}

      {createOpen ? (
        <Modal title="Create smart list" onClose={() => setCreateOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Field label="List name">
              <Input value={name} onChange={setName} placeholder="e.g. UK Fintech Founders" />
            </Field>
            <Field label="Membership tag (optional)">
              <Input value={tag} onChange={setTag} placeholder="Defaults to List: <name>" />
            </Field>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <button type="button" className="btn secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
              <button type="button" className="btn" disabled={creating || !name.trim()} onClick={create}>
                {creating ? 'Creating…' : 'Create list'}
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

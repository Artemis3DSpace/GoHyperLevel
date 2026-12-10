import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon } from '../icons';
import { useSession } from '../session';
import { Empty, Modal, PageHead, Spinner, act, useLoad } from '../ui';
import { ACTOR_BADGE, FILTER_TYPES, daysLeft, entityIcon, requestUndo, timeLabel, dayLabel, type UndoEntry } from '../undo/shared';
import '../undo/undo.css';

/**
 * Trash of the sub-account: every record deleted in the last days (30 by default), with what comes back along
 * (notes, tasks, deals of a contact …). Restoring is the same as "Undo"; admins can empty it for good.
 */

type Ask = { kind: 'one'; e: UndoEntry } | { kind: 'all' } | null;

function Confirm({ ask, onClose, onDone }: { ask: NonNullable<Ask>; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const one = ask.kind === 'one';
  return (
    <Modal
      title="Delete this notification permanently?"
      onClose={onClose}
      className="undo-modal"
      footer={
        <>
          <button className="btn secondary undo-big" onClick={onClose}>
            Abbrechen
          </button>
          <button
            className="btn danger undo-big"
            disabled={busy}
            data-tour="trash-purge-confirm"
            onClick={async () => {
              setBusy(true);
              const r = await act(() => api.del(one ? `/api/undo/${ask.e.id}` : '/api/undo/trash'), one ? 'Deleted permanently' : 'Trash emptied');
              setBusy(false);
              if (r) (onDone(), onClose());
            }}
          >
            Delete permanently
          </button>
        </>
      }
    >
      <p>{one ? `“${ask.e.label.replace(/ deleted$/, '').replace(/ gelöscht$/, '').replace(/ deleted$/, '')}” ` : 'Everything in the trash '}will now be permanently deleted and <strong>cannot be restored</strong>.</p>
    </Modal>
  );
}

export function Trash() {
  const session = useSession();
  const admin = session.user.role === 'admin';
  const [q, setQ] = useState('');
  const [entity, setEntity] = useState('');
  const [ask, setAsk] = useState<Ask>(null);
  const [days, setDays] = useState<number | null>(null);
  const [edit, setEdit] = useState('');
  const list = useLoad(() => api.get<{ items: UndoEntry[]; retention_days: number; can_purge: boolean }>(`/api/undo/trash?${new URLSearchParams({ ...(q.trim() ? { q: q.trim() } : {}), ...(entity ? { entity } : {}) })}`), [q, entity]);
  useEffect(() => {
    const on = () => void list.reload();
    window.addEventListener('pghl:undone', on);
    return () => window.removeEventListener('pghl:undone', on);
  }, [list.reload]);
  useEffect(() => {
    if (admin) api.get<{ retention_days: number }>('/api/undo/settings').then((s) => (setDays(s.retention_days), setEdit(String(s.retention_days)))).catch(() => undefined);
  }, [admin, session.locationId]);
  const items = list.data?.items ?? [];
  const keep = list.data?.retention_days ?? days ?? 30;

  return (
    <>
      <PageHead title="Trash" sub={`Deleted items stay here for ${keep} days and can be restored with everything that belongs to them.`}>
        <button className="btn secondary undo-big" onClick={() => window.dispatchEvent(new Event('pghl:verlauf'))} data-tour="trash-history">
          <Icon name="history" size={16} /> History
        </button>
        {admin && items.length > 0 && (
          <button className="btn secondary undo-big undo-danger" onClick={() => setAsk({ kind: 'all' })} data-tour="trash-empty">
            <Icon name="trash" size={16} /> Empty trash
          </button>
        )}
      </PageHead>
      <div className="trash-bar" data-tour="trash-filters">
        <input type="search" className="undo-search" placeholder="Search trash…" aria-label="Search trash" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={entity} onChange={(e) => setEntity(e.target.value)} aria-label="Filter by type" style={{ minHeight: 'var(--undo-hit)', fontSize: 15 }}>
          <option value="">All types</option>
          {FILTER_TYPES.map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
      </div>
      {list.loading && !list.data ? (
        <Spinner />
      ) : items.length ? (
        <ul className="trash-list" data-tour="trash-list">
          {items.map((e) => {
            const badge = ACTOR_BADGE[e.actor_kind];
            return (
              <li key={e.id} className="undo-row trash-row" data-tour="trash-item">
                <span className="undo-ico">
                  <Icon name={entityIcon(e.entity)} size={18} />
                </span>
                <div className="undo-row-body">
                  <div className="undo-row-title">{e.label.replace(/ gelöscht$/, '').replace(/ deleted$/, '')}</div>
                  <div className="undo-row-meta muted small">
                    {dayLabel(e.at)}, {timeLabel(e.at)} deleted by {e.mine ? 'you' : e.actor}
                    {badge && <span className="undo-badge">{badge}</span>}
                    <span className="trash-expiry"> · {daysLeft(e.expires_at)} days left</span>
                  </div>
                  {e.kids_text && <p className="small" style={{ margin: '6px 0 0' }}>Comes back with it: {e.kids_text}</p>}
                  {e.notice && <p className="undo-notice">{e.notice}</p>}
                </div>
                <div className="trash-act">
                  {e.can_undo ? (
                    <button
                      className="btn undo-big"
                      data-tour="trash-restore"
                      aria-label={`Restore: ${e.label.replace(/ gelöscht$/, '').replace(/ deleted$/, '')}`}
                      onClick={async () => {
                        await requestUndo(e, { single: true });
                        void list.reload();
                      }}
                    >
                      <Icon name="undo" size={16} /> Restore
                    </button>
                  ) : (
                    <span className="muted small undo-why">{e.restorable ? `only ${e.actor} or an admin` : e.reason}</span>
                  )}
                  {admin && (
                    <button className="btn secondary undo-big undo-danger" onClick={() => setAsk({ kind: 'one', e })} aria-label={`Delete permanently: ${e.label.replace(/ gelöscht$/, '').replace(/ deleted$/, '')}`}>
                      Delete permanently
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>{q || entity ? 'Nothing matching in the trash.' : 'The trash is empty – deleted contacts, tasks, deals and more appear here.'}</Empty>
      )}
      {admin && days !== null && (
        <form
          className="trash-retention"
          data-tour="trash-retention"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await act(() => api.put<{ retention_days: number }>('/api/undo/settings', { retention_days: Number(edit) }), 'Retention saved');
            if (r) (setDays(r.retention_days), void list.reload());
          }}
        >
          <label htmlFor="undo-days">Retention in trash and history</label>
          <input id="undo-days" type="number" min={1} max={365} value={edit} onChange={(e) => setEdit(e.target.value)} />
          <span>days</span>
          <button className="btn secondary undo-big" disabled={Number(edit) === days}>
            Save
          </button>
        </form>
      )}
      {ask && <Confirm ask={ask} onClose={() => setAsk(null)} onDone={() => void list.reload()} />}
    </>
  );
}

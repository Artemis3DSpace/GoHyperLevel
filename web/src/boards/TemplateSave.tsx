import { useState } from 'react';
import { api } from '../api';
import { Icon } from '../icons';
import { Check, Field, Input, Modal, Select, Spinner, Textarea, act, useLoad } from '../ui';
import type { BoardFull, TemplateItem, TemplateReview } from './types';

const CATEGORIES: [string, string][] = [['vertrieb', 'Sales'], ['service', 'Service'], ['projekte', 'Projects'], ['marketing', 'Marketing'], ['agentur', 'Agency'], ['sonstiges', 'Other']];

export function ReviewList({ review }: { review: TemplateReview }) {
  return (
    <ul className="bd-review">
      {review.checks.map((c, i) => (
        <li key={i} className={c.level}>
          <Icon name={c.level === 'ok' ? 'ok' : c.level === 'warn' ? 'flag' : 'fail'} size={15} />
          <span>{c.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Saves the board as a template – only its configuration, never data – for this sub-account or the Marktplatz (admins). */
export function TemplateSave({ board, admin, onClose, onDone }: { board: BoardFull; admin: boolean; onClose: () => void; onDone: (t: TemplateItem) => void }) {
  const { data, error, loading } = useLoad(() => api.get<{ review: TemplateReview; stripped: string[]; widgets: number }>(`/api/board-templates/check?board_id=${board.id}`), [board.id]);
  const [name, setName] = useState(board.name);
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('sonstiges');
  const [scope, setScope] = useState<'location' | 'marketplace'>('location');
  const [approve, setApprove] = useState(false);
  const [read, setRead] = useState(false);
  const market = scope === 'marketplace';
  const review = data?.review;
  const blocked = review?.verdict === 'fail' || (market && (!approve || (review?.verdict === 'warn' && !read)));
  return (
    <Modal
      title="Save as template"
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn"
            disabled={!review || blocked || !name.trim()}
            onClick={async () => {
              const r = await act(() => api.post<TemplateItem>('/api/board-templates', { board_id: board.id, name, description, category, scope, ...(market ? { approve: true, accept_warnings: read } : {}) }), market ? 'Published in Marketplace' : 'Template saved');
              if (r) {
                onDone(r);
                onClose();
              }
            }}
          >
            {market ? 'Publish' : 'Save'}
          </button>
        </>
      }
    >
      <p className="muted small">A template contains only the layout and widget settings – no contacts, figures or credentials. Whoever uses it sees data from their own sub-account.</p>
      <Field label="Name">
        <Input value={name} onChange={setName} maxLength={80} />
      </Field>
      <Field label="Description">
        <Textarea value={description} onChange={setDescription} maxLength={600} rows={3} placeholder="What is this board good for?" />
      </Field>
      <Field label="Category">
        <Select value={category} onChange={setCategory} options={CATEGORIES} />
      </Field>
      <div className="field">
        <span>Who may use it?</span>
        <div className="chips" role="radiogroup" aria-label="Who may use it?">
          <button type="button" role="radio" aria-checked={!market} className={`chip${!market ? ' on' : ''}`} onClick={() => setScope('location')}>
            This sub-account only
          </button>
          <button type="button" role="radio" aria-checked={market} className={`chip${market ? ' on' : ''}`} onClick={() => setScope('marketplace')} disabled={!admin} title={admin ? '' : 'Only admins may publish'}>
            Publish in Marketplace
          </button>
        </div>
      </div>
      <h4 className="bd-h4">Review</h4>
      {loading && <Spinner />}
      {error && <p className="bd-error">{error}</p>}
      {review && <ReviewList review={review} />}
      {data && data.stripped.length > 0 && (
        <p className="muted small">
          Not included (belong to this sub-account; whoever uses the template chooses them again): {data.stripped.join(', ')}.
        </p>
      )}
      {market && review && (
        <div className="bd-consent">
          {review.verdict === 'warn' && <Check checked={read} onChange={setRead} label="I have read the notes." />}
          <Check checked={approve} onChange={setApprove} label="I want to publish this template in the Marketplace. All sub-accounts in this installation can then install it." />
        </div>
      )}
    </Modal>
  );
}

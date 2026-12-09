import { useState } from 'react';
import { api } from '../api';
import { Icon } from '../icons';
import { useT } from '../i18n';
import { act, Badge, Field, Modal, Select, Textarea, useLoad } from '../ui';

/**
 * "Spam / Blockieren" in the conversation header (modules/inbox-spam.ts): marks the contact as spam and blocks it – new
 * messages are archived silently, calls rejected – and the same place unblocks it again. The inbox filter "Spam" lists the
 * conversations of blocked senders.
 */

const REASONS: [string, string][] = [
  ['spam', 'Spam'],
  ['harassment', 'Harassment'],
  ['other', 'Other'],
];

export function SpamButton({ contactId, onChanged }: { contactId: string; onChanged: () => void }) {
  const t = useT('spam');
  const st = useLoad(() => api.get<{ blocked: boolean; reason?: string; blocked_messages?: number; blocked_calls?: number }>(`/api/blocked-contacts/${contactId}`).catch(() => null), [contactId]);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('spam');
  const [note, setNote] = useState('');
  if (!st.data) return null;
  if (st.data.blocked)
    return (
      <span className="row" style={{ gap: 6, alignItems: 'center' }} data-tour="inbox-blocked">
        <Badge tone="red">
          <Icon name="shield" size={12} /> {t('Blocked')}
          {st.data.blocked_messages || st.data.blocked_calls ? ` · ${t('{m} messages, {c} calls intercepted', { m: st.data.blocked_messages ?? 0, c: st.data.blocked_calls ?? 0 })}` : ''}
        </Badge>
        <button className="btn small secondary" onClick={async () => (await act(() => api.del(`/api/blocked-contacts/${contactId}`), t('Unblocked'))) && (st.reload(), onChanged())}>
          {t('Unblock')}
        </button>
      </span>
    );
  return (
    <>
      <button className="btn small secondary" data-tour="inbox-spam" onClick={() => setOpen(true)} title={t('Mark as spam and block the sender')}>
        <Icon name="shield" size={14} /> {t('Spam')}
      </button>
      {open && (
        <Modal
          title={t('Mark as spam & block')}
          onClose={() => setOpen(false)}
          footer={
            <button
              className="btn danger"
              onClick={async () => {
                if (!(await act(() => api.post('/api/blocked-contacts', { contact_id: contactId, reason, note }), t('Sender blocked')))) return;
                setOpen(false);
                st.reload();
                onChanged();
              }}
            >
              {t('Block')}
            </button>
          }
        >
          <p style={{ marginTop: 0 }}>{t('New messages from this sender are archived silently – no notification, no workflow. Calls are rejected. The conversation leaves the inbox (filter “Spam”).')}</p>
          <Field label={t('Reason')}>
            <Select value={reason} onChange={setReason} options={REASONS.map(([k, l]) => [k, t(l)] as [string, string])} />
          </Field>
          <Field label={t('Note (optional)')}>
            <Textarea value={note} onChange={setNote} rows={2} maxLength={500} />
          </Field>
          <p className="muted small">{t('Undo any time with “Unblock” in the conversation.')}</p>
        </Modal>
      )}
    </>
  );
}

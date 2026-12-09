import { api } from '../api';
import { Check, Field, Select, act, toast, useLoad } from '../ui';
import './quickwins.css';
import { useT } from '../i18n';

/** Workflow error handling in the editor: the step option, the workflow's reaction to a failed step, and repeating stopped runs. Docs: docs/workflow-actions.md → Fehlerbehandlung. */

/** "Ignore errors and go on" on one step. */
export function ContinueOnError({ step, set }: { step: any; set: (patch: Record<string, unknown>) => void }) {
  const t = useT('workflows');
  return (
    <div data-tour="wf-step-ignore" style={{ marginTop: 10 }}>
      <Check checked={step.continue_on_error === true} onChange={(v) => set({ continue_on_error: v ? true : undefined })} label={t('Ignore errors and go on')} />
      <small className="muted">{t('The error only goes into the log, the flow goes on.')}</small>
    </div>
  );
}

/** What the workflow does when a step fails: start another workflow, tell the team by bell (push) and/or e-mail. */
export function ErrorSettings({ w, update }: { w: any; update: (patch: Record<string, any>) => void }) {
  const t = useT('workflows');
  const list = useLoad(() => api.get<any[]>('/api/workflows').catch(() => []), []);
  const s = w.settings ?? {};
  const set = (patch: Record<string, unknown>) => update({ settings: { ...s, ...patch } });
  const others = (list.data ?? []).filter((x) => x.id !== w.id);
  const missing = s.on_error_workflow_id && !others.some((x) => x.id === s.on_error_workflow_id);
  return (
    <div className="qw-box" data-tour="wf-error-settings" style={{ marginTop: 14 }}>
      <h3>{t('When a step fails')}</h3>
      <Field label={t('On error: start another workflow')} hint={t('The chosen workflow runs for the same contact; {{event.error.message}}, {{event.error.step}} and {{event.error.workflow}} are available there. It must be active and should have the trigger “Manual”.')}>
        <Select value={s.on_error_workflow_id ?? ''} onChange={(v) => set({ on_error_workflow_id: v })} placeholder={t('– none –')} options={[...others.map((x) => [x.id, x.status === 'active' ? x.name : t('{name} (not active)', { name: x.name })] as [string, string]), ...(missing ? ([[s.on_error_workflow_id, t('(deleted workflow)')]] as [string, string][]) : [])]} />
      </Field>
      <Check checked={!!s.error_bell} onChange={(v) => set({ error_bell: v })} label={t('Notify the team by bell (push notification with the failed step)')} />
      <Check checked={!!s.error_email} onChange={(v) => set({ error_email: v })} label={t('Notify the team by email (to the company email, with step, error and contact)')} />
      <small className="muted">{t('At most 10 notifications per hour; turn on push under My account → “Workflow errors”.')}</small>
    </div>
  );
}

/** Repeats one stopped run from the step that failed. */
export function RetryButton({ run, onDone }: { run: { id: string; status: string }; onDone: () => void }) {
  const t = useT('workflows');
  if (run.status !== 'failed') return null;
  return (
    <button
      className="btn small secondary"
      data-tour="wf-retry"
      title={t('Continues the run at the failed step – the steps before it do not run again')}
      onClick={async () => {
        const r = await act(() => api.post(`/api/workflow-runs/${run.id}/retry`));
        if (r) toast(r.status === 'failed' ? t('Failed again – see the log') : t('Run continued'));
        onDone();
      }}
    >
      {t('Retry from the error')}
    </button>
  );
}

/** Repeats all stopped runs of the workflow. */
export function RetryAll({ workflowId, count, onDone }: { workflowId: string; count: number; onDone: () => void }) {
  const t = useT('workflows');
  if (!count) return null;
  return (
    <div className="qw-box" style={{ marginBottom: 10 }}>
      <strong>{t.plural(count, { one: '1 Lauf ist fehlgeschlagen.', other: '{n} runs have failed.' })}</strong>{' '}
      <button
        className="btn small"
        onClick={async () => {
          const r = await act(() => api.post(`/api/workflows/${workflowId}/retry-failed`));
          if (r) toast(r.failed_again ? t('{n} retried, {failed} failed again', { n: r.retried, failed: r.failed_again }) : t('{n} retried', { n: r.retried }));
          onDone();
        }}
      >
        {t('Retry all from the error')}
      </button>
    </div>
  );
}

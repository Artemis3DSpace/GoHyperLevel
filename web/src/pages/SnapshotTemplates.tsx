import { useState } from 'react';
import { api } from '../api';
import { useT } from '../i18n';
import { useSession } from '../session';
import { Badge, Check, Field, Modal, Select, act, toast, useLoad } from '../ui';

/**
 * Built-in templates („Vorlagen“) on the agency's Snapshots tab: ready-made snapshots that ship with the app – the first is
 * „Software- & SaaS-Firma (HQ)“ – loaded into a sub-account in one click (server/modules/hq-template.ts,
 * docs/company-playbook.md). Names and descriptions come from the server as data and stay German.
 */

interface TemplateCard {
  id: string;
  name: string;
  description: string;
  summary: Record<string, number | boolean>;
  pipelines: { name: string; stages: string[] }[];
  forms: string[];
  workflows: string[];
  applied_at: string | null;
}

export function SnapshotTemplates() {
  const t = useT('templates');
  const session = useSession();
  const list = useLoad(() => api.get<TemplateCard[]>(`/api/snapshot-templates?location_id=${encodeURIComponent(session.locationId)}`), [session.locationId]);
  const [open, setOpen] = useState<TemplateCard | null>(null);
  const [target, setTarget] = useState(session.locationId);
  const [activate, setActivate] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!list.data?.length) return null;

  const load = async (again: boolean) => {
    if (!open) return;
    setBusy(true);
    const r = await act(() => api.post<{ created: Record<string, any>; warnings: string[] }>(`/api/snapshot-templates/${open.id}/apply`, { location_id: target, activate_workflows: activate, again }));
    setBusy(false);
    if (!r) return;
    toast(t('Loaded: {forms} forms, {workflows} workflows, {articles} help articles, {routines} routines', { forms: r.created.forms, workflows: r.created.workflows, articles: r.created.kb_articles, routines: r.created.routines }));
    if (r.warnings.length) toast(t('Not everything worked: {list}', { list: r.warnings.join(' · ') }));
    setOpen(null);
    list.reload();
  };

  return (
    <div className="card" style={{ marginBottom: 12 }} data-tour="snapshot-templates">
      <h3 style={{ marginTop: 0 }}>{t('Templates by {brand}', { brand: session.branding.name })}</h3>
      <p className="muted small">{t('Ready-made starter kits for a whole company – loaded into a sub-account in one click. Workflows and help articles arrive as drafts.')}</p>
      {list.data.map((x) => (
        <div key={x.id} className="row" style={{ alignItems: 'flex-start', gap: 12, padding: '8px 0' }}>
          <div className="grow">
            <strong>{x.name}</strong> {x.applied_at && <Badge tone="green">{t('loaded here')}</Badge>}
            <div className="muted small">{x.description}</div>
            <div className="small" style={{ marginTop: 4 }}>
              {t('{pipelines} pipelines · {forms} forms · {workflows} workflows · {templates} e-mail templates · {articles} help articles · {dashboards} dashboard · {routines} routines', {
                pipelines: Number(x.summary.pipelines),
                forms: Number(x.summary.forms),
                workflows: Number(x.summary.workflows),
                templates: Number(x.summary.templates),
                articles: Number(x.summary.kb_articles),
                dashboards: Number(x.summary.dashboards),
                routines: Number(x.summary.routines),
              })}
            </div>
          </div>
          <button className="btn small" onClick={() => (setOpen(x), setTarget(session.locationId), setActivate(false))}>
            {t('Load into sub-account')}
          </button>
        </div>
      ))}
      {open && (
        <Modal
          title={t('Load “{name}”', { name: open.name })}
          onClose={() => setOpen(null)}
          wide
          footer={
            <>
              <button className="btn secondary" onClick={() => setOpen(null)}>
                {t('Cancel')}
              </button>
              <button className="btn" disabled={!target || busy} onClick={() => load(target === session.locationId && !!open.applied_at)}>
                {busy ? t('Loading …') : t('Load')}
              </button>
            </>
          }
        >
          <p className="muted">{t('Adds everything as a copy. Nothing existing is changed; an empty sub-account gets the template’s three pipelines instead of the default pipeline.')}</p>
          <Field label={t('Target sub-account')}>
            <Select value={target} onChange={setTarget} options={session.locations.map((l) => [l.id, l.name])} />
          </Field>
          <Check checked={activate} onChange={setActivate} label={t('Activate workflows right away (otherwise as drafts – recommended until e-mail sending and texts are checked)')} />
          {target === session.locationId && open.applied_at && <p className="small">{t('This template is already loaded here – loading it again creates everything twice.')}</p>}
          <h4>{t('Pipelines')}</h4>
          <ul className="small">
            {open.pipelines.map((p) => (
              <li key={p.name}>
                <strong>{p.name}</strong>: {p.stages.join(' → ')}
              </li>
            ))}
          </ul>
          <h4>{t('Forms')}</h4>
          <p className="small">{open.forms.join(' · ')}</p>
          <h4>{t('Workflows')}</h4>
          <ul className="small">
            {open.workflows.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}

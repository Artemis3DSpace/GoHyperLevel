import { api } from '../api';
import { Field, MergeHint, Select, Textarea, useLoad } from '../ui';

/** Workflow step „KI-Agent ausführen“ (agent_run): agent, task with placeholders, where the answer goes. */
export function AgentStep({ step, set, customFields }: { step: any; set: (p: any) => void; customFields: any[] }) {
  const agents = useLoad(() => api.get<any[]>('/api/agents?usable=automation'), []);
  const target = step.target ?? 'log';
  return (
    <>
      <Field label="Agent" hint="Runs with the permissions of the person who created it – within this sub-account only.">
        <Select value={step.agent_id} onChange={(v) => set({ agent_id: v })} placeholder="Choose…" options={(agents.data ?? []).map((a) => [a.id, `${a.emoji} ${a.name}`] as [string, string])} />
      </Field>
      <Field label="Task" hint="The agent automatically receives the contact and trigger details.">
        <Textarea value={step.prompt} onChange={(v) => set({ prompt: v })} rows={5} placeholder="e.g. Research {{contact.first_name}}’s company and create a task for the sales team." />
      </Field>
      <MergeHint />
      <Field label="Agent reply">
        <Select
          value={target}
          onChange={(v) => set({ target: v })}
          options={[
            ['log', 'Only in the workflow log'],
            ['note', 'As a note on the contact'],
            ['field', 'Write to a custom field'],
          ]}
        />
      </Field>
      {target === 'field' && (
        <Field label="Field">
          <Select value={step.field} onChange={(v) => set({ field: v })} placeholder="Choose…" options={customFields.map((f: any) => [`custom.${f.key}`, f.label] as [string, string])} />
        </Field>
      )}
      <p className="muted small">Actions that require confirmation (such as sending messages in “Ask before making changes” mode) are not run automatically here – they appear under AI agents → Approvals. Costs count towards the monthly limit.</p>
    </>
  );
}

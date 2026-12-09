import { api } from '../api';
import { Field, MergeHint, Select, Textarea, useLoad } from '../ui';

/** Workflow step „KI-Agent ausführen“ (agent_run): agent, task with placeholders, where the answer goes. */
export function AgentStep({ step, set, customFields }: { step: any; set: (p: any) => void; customFields: any[] }) {
  const agents = useLoad(() => api.get<any[]>('/api/agents?usable=automation'), []);
  const target = step.target ?? 'log';
  return (
    <>
      <Field label="Agent" hint="Läuft with the Rechten the Person, the ihn angelegt has – nur in diesem Sub-Account.">
        <Select value={step.agent_id} onChange={(v) => set({ agent_id: v })} placeholder="choose…" options={(agents.data ?? []).map((a) => [a.id, `${a.emoji} ${a.name}`] as [string, string])} />
      </Field>
      <Field label="Auftrag" hint="Kontakt and Auslöser bekommt the Agent automatisch dazu.">
        <Textarea value={step.prompt} onChange={(v) => set({ prompt: v })} rows={5} placeholder="z. B. Recherchiere the Firma von {{contact.first_name}} and lege a Aufgabe for the Vertrieb to." />
      </Field>
      <MergeHint />
      <Field label="Antwort des Agenten">
        <Select
          value={target}
          onChange={(v) => set({ target: v })}
          options={[
            ['log', 'Nur im Protokoll des Workflows'],
            ['note', 'Als Notiz am Kontakt'],
            ['field', 'In ein eigenes Feld schreiben'],
          ]}
        />
      </Field>
      {target === 'field' && (
        <Field label="Field">
          <Select value={step.field} onChange={(v) => set({ field: v })} placeholder="choose…" options={customFields.map((f: any) => [`custom.${f.key}`, f.label] as [string, string])} />
        </Field>
      )}
      <p className="muted small">Aktionen, die eine Bestätigung brauchen (z. B. Nachrichten senden im Modus „Vor Änderungen fragen“), führt der Agent hier nicht aus – sie landen unter KI-Agenten → Freigaben. Kosten zählen aufs Monatslimit.</p>
    </>
  );
}

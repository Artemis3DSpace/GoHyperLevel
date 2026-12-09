import { api } from '../api';
import { Field, Input, Select, Textarea, useLoad } from '../ui';
import { prioLabel, type Person, type Project, type Status } from './PmKit';
import { useT } from '../i18n';

/** Workflow editor parts for the planner: filters of the `task.*` triggers and the steps pm_create_task / pm_move_task / pm_assign_task. */

// German labels (message ids of the pm catalog), shown through t()
const CATEGORIES: [string, string][] = [
  ['todo', 'To do'],
  ['active', 'In progress'],
  ['done', 'Done'],
];

const usePeople = () => useLoad(() => api.get<Person[]>('/api/pm/team'), []).data ?? [];
const useProjects = () => useLoad(() => api.get<Project[]>('/api/pm/projects'), []).data ?? [];

/** Filters of task.created / task.status_changed / task.overdue / task.assigned / task.completed. */
export function PmTriggerFilter({ type, config, set }: { type: string; config: Record<string, any>; set: (patch: Record<string, any>) => void }) {
  const t = useT('pm');
  const projects = useProjects();
  const people = usePeople();
  const statuses = useLoad(() => (config.project_id ? api.get<Status[]>(`/api/pm/projects/${config.project_id}/statuses`) : Promise.resolve([] as Status[])), [config.project_id]).data ?? [];
  return (
    <>
      <Field label={t('Only in project (optional)')}>
        <Select value={config.project_id} onChange={(v) => set({ project_id: v, status_id: '' })} placeholder={t('any project')} options={projects.map((p) => [p.id, p.name])} />
      </Field>
      {type === 'task.status_changed' && (
        <div className="grid2">
          <Field label={t('New status (optional)')}>
            <Select value={config.status_id} onChange={(v) => set({ status_id: v })} placeholder={config.project_id ? t('any') : t('choose a project first')} options={statuses.map((s) => [s.id, s.name])} />
          </Field>
          <Field label={t('Or category')}>
            <Select value={config.category} onChange={(v) => set({ category: v })} placeholder={t('any')} options={CATEGORIES.map(([k, l]) => [k, t(l)] as [string, string])} />
          </Field>
        </div>
      )}
      {type === 'task.assigned' && (
        <Field label={t('Only if assigned to (optional)')}>
          <Select value={config.user_id} onChange={(v) => set({ user_id: v })} placeholder={t('anyone')} options={people.map((p) => [p.id, p.name])} />
        </Field>
      )}
    </>
  );
}

export function PmStepEditor({ step, set }: { step: Record<string, any>; set: (patch: Record<string, any>) => void }) {
  const t = useT('pm');
  const projects = useProjects();
  const people = usePeople();
  if (step.type === 'pm_create_task')
    return (
      <>
        <Field label={t('Title')} hint={t('Placeholders like {{contact.first_name}} are possible')}>
          <Input value={step.title} onChange={(v) => set({ title: v })} />
        </Field>
        <Field label={t('Description')}>
          <Textarea value={step.description} onChange={(v) => set({ description: v })} />
        </Field>
        <div className="grid2">
          <Field label={t('Project')} hint={t('Empty = project “General”')}>
            <Select value={step.project_id} onChange={(v) => set({ project_id: v })} placeholder={t('General')} options={projects.filter((p) => !p.is_default).map((p) => [p.id, p.name])} />
          </Field>
          <Field label={t('Owner')}>
            <Select value={step.assignee} onChange={(v) => set({ assignee: v })} placeholder={t('nobody')} options={people.map((p) => [p.id, p.name])} />
          </Field>
          <Field label={t('Due in (days)')}>
            <Input type="number" value={step.due_in_days} onChange={(v) => set({ due_in_days: v })} />
          </Field>
          <Field label={t('Priority')}>
            <Select value={String(step.priority ?? '')} onChange={(v) => set({ priority: v === '' ? undefined : Number(v) })} placeholder={t('Default')} options={[4, 3, 2, 1, 0].map((p) => [String(p), prioLabel(p)])} />
          </Field>
        </div>
        <Field label={t('Subtasks (one per line)')}>
          <Textarea value={(step.subtasks ?? []).join('\n')} onChange={(v) => set({ subtasks: v.split('\n').map((x) => x.trim()).filter(Boolean) })} />
        </Field>
      </>
    );
  if (step.type === 'pm_move_task')
    return (
      <>
        <Field label={t('Task')} hint={t('Empty = the task from the trigger (task triggers only)')}>
          <Input value={step.task_id} onChange={(v) => set({ task_id: v })} placeholder="{{event.task.id}}" />
        </Field>
        <div className="grid2">
          <Field label={t('Status (name in the project)')}>
            <Input value={step.status} onChange={(v) => set({ status: v, category: '' })} placeholder={t('e.g. In review')} />
          </Field>
          <Field label={t('Or category')}>
            <Select value={step.category} onChange={(v) => set({ category: v, status: '' })} placeholder="–" options={CATEGORIES.map(([k, l]) => [k, t(l)] as [string, string])} />
          </Field>
        </div>
      </>
    );
  return (
    <>
      <Field label={t('Task')} hint={t('Empty = the task from the trigger (task triggers only)')}>
        <Input value={step.task_id} onChange={(v) => set({ task_id: v })} placeholder="{{event.task.id}}" />
      </Field>
      <div className="grid2">
        <Field label={t('Person')}>
          <Select value={step.user_id} onChange={(v) => set({ user_id: v })} placeholder={t('choose…')} options={people.map((p) => [p.id, p.name])} />
        </Field>
        <Field label={t('How')}>
          <Select value={step.mode ?? 'add'} onChange={(v) => set({ mode: v })} options={[['add', t('Assign in addition')], ['set', t('Assign as the only person')]]} />
        </Field>
      </div>
    </>
  );
}

import { useState } from 'react';
import { DEFAULT_GOAL } from '../../../server/services/areas-model';
import { api } from '../api';
import { GoalPicker } from '../areas/GoalSetup';
import { useT } from '../i18n';
import { Icon, type IconName } from '../icons';
import { can, useSession } from '../session';
import { update } from '../theme/store';
import { loadAcademy } from '../tour/progress';
import { Modal, navigate, toastError } from '../ui';
import { dataChoices, skipGoals, successChoices, suggestedSuccess, type Choice, type DataChoice, type SuccessChoice } from './first-run-model';
import { savePlan } from './plan';
import './onboarding.css';

/**
 * Der Willkommens-Assistent – the first thing a new login sees (instead of the bare goal dialog): three short steps with
 * a visible progress, "Skip" on every one of them.
 *   1. Was machst du?      → the goals of the Einfach-Modus (which areas stay in the menu – areas/GoalSetup.tsx)
 *   2. Deine Daten         → import a CSV, move from another tool, practise in the Übungs-Firma, or start empty
 *   3. Dein erster Erfolg  → a booking page, a form, a landing page or a course – the page opens with its dialog
 * Finishing saves the goals (like the old dialog did), remembers the answers for the "First steps" card on the
 * dashboard (./FirstSteps.tsx) and goes straight to the first thing to do. Skipping in step 1 keeps the whole menu
 * ("Everything"), later the goals chosen so far (./first-run-model.ts skipGoals) – and still leaves the card, so nothing is lost.
 */

const STEPS = 3;

function Choices<K extends string>({ items, value, onChange, label }: { items: Choice<K>[]; value: K; onChange: (v: K) => void; label: string }) {
  const t = useT('onboarding');
  return (
    <div className="gs-goals fr-choices" role="radiogroup" aria-label={label}>
      {items.map((c) => (
        <button key={c.id} type="button" role="radio" aria-checked={value === c.id} className={`gs-goal${value === c.id ? ' on' : ''}`} onClick={() => onChange(c.id)} data-tour={`firstrun-${c.id}`}>
          <b>
            <Icon name={c.icon as IconName} size={18} /> {t(c.label)} <span className="gs-check">{value === c.id ? '✓' : ''}</span>
          </b>
          <span className="muted small">{t(c.text)}</span>
        </button>
      ))}
    </div>
  );
}

export function FirstRun() {
  const t = useT('onboarding');
  const session = useSession();
  const admin = session.user.role === 'admin';
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [goals, setGoals] = useState<string[]>(() => (admin ? ['all'] : [DEFAULT_GOAL]));
  const [data, setData] = useState<DataChoice>('import');
  const [success, setSuccess] = useState<SuccessChoice | null>(null);
  if (!open) return null;
  const datas = dataChoices({ admin, settings: can(session, 'settings') });
  const successes = successChoices(goals);
  // the suggestion follows the goals until a first success was picked by hand
  const picked: SuccessChoice = success && successes.some((c) => c.id === success) ? success : suggestedSuccess(goals);
  const chosenGoals = goals.length ? goals : [admin ? 'all' : DEFAULT_GOAL];

  const close = (skipped: boolean) => {
    setOpen(false);
    void update({ goals: skipped ? skipGoals(step, goals) : chosenGoals, goal_asked: true, asked: true });
    savePlan(session.user.id, { data: skipped ? 'empty' : data, success: picked, at: new Date().toISOString(), ...(skipped ? { skipped: true } : {}) });
  };

  const finish = async () => {
    if (busy) return;
    if (data === 'practice') {
      // The Übungs-Firma: created and filled once (POST /api/academy/sandbox), then opened – the banner there says it is made up.
      setBusy(true);
      const sb = await api.post<{ id: string }>('/api/academy/sandbox', {}).catch((e: unknown) => (toastError(e), null));
      setBusy(false);
      if (!sb) return;
      close(false);
      void loadAcademy(true);
      session.switchLocation(sb.id, 'dashboard');
      return;
    }
    close(false);
    // data first (an import or a move), otherwise straight to the first success
    navigate(data === 'empty' ? successes.find((c) => c.id === picked)!.to : datas.find((c) => c.id === data)!.to);
  };

  const title = step === 1 ? t('Welcome! What do you do?') : step === 2 ? t('Where does your data come from?') : t('Your first win');
  return (
    <Modal
      title={title}
      wide
      className="fr-modal"
      onClose={() => close(true)}
      footer={
        <>
          <button type="button" className="btn secondary fr-skip" onClick={() => close(true)} data-tour="firstrun-skip">
            {t('Skip')}
          </button>
          {step > 1 && (
            <button type="button" className="btn secondary" onClick={() => setStep(step - 1)}>
              {t('Back')}
            </button>
          )}
          {step < STEPS ? (
            <button type="button" className="btn" disabled={step === 1 && !goals.length} onClick={() => setStep(step + 1)} data-tour="firstrun-next">
              {t('Next')}
            </button>
          ) : (
            <button type="button" className="btn" disabled={busy} onClick={() => void finish()} data-tour="firstrun-go">
              {busy ? t('Setting up the practice company …') : t('Let’s go')}
            </button>
          )}
        </>
      }
    >
      <div className="fr-progress" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS} aria-valuenow={step} aria-valuetext={t('Step {n} of {total}', { n: step, total: STEPS })}>
        <span className="fr-dots" aria-hidden="true">
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className={i + 1 < step ? 'done' : i + 1 === step ? 'on' : ''} />
          ))}
        </span>
        <span className="muted small">{t('Step {n} of {total}', { n: step, total: STEPS })}</span>
      </div>
      {step === 1 && (
        <>
          <p className="muted fr-lead">{t('We only show the areas you need for it. Everything else is under “More” – nothing is deleted or locked.')}</p>
          <GoalPicker value={goals} onChange={setGoals} />
        </>
      )}
      {step === 2 && (
        <>
          <p className="muted fr-lead">{t('HyperLevel makes sense right away with real data. You can always do this later.')}</p>
          <Choices items={datas} value={data} onChange={setData} label={t('Where does your data come from?')} />
        </>
      )}
      {step === 3 && (
        <>
          <p className="muted fr-lead">{t('Pick one thing that goes live today. The page opens with the right dialog straight away.')}</p>
          <Choices items={successes} value={picked} onChange={setSuccess} label={t('Your first win')} />
          <p className="muted small fr-after">{t('After that, the “First steps” card on the dashboard shows you what is still missing.')}</p>
        </>
      )}
    </Modal>
  );
}

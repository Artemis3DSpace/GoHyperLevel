import { useEffect, useState } from 'react';
import { api } from '../api';
import { useT } from '../i18n';
import { useSession } from '../session';
import { useLook } from '../theme/store';
import { Link } from '../ui';
import { missingSetup, type SetupFacts, type SetupKey } from './setup-model';
import './settings-easy.css';

/**
 * "What do I need to set up?" – at the top of Einstellungen in the Einfach-Modus: only the steps that are still missing
 * (rules: ./setup-model.ts), each a link to the section that fixes it. Nothing missing → no card. ✕ hides it in this
 * browser for this sub-account.
 */

const hideKey = (loc: string) => `hl.setup.hide.${loc}`;
const ok = <T,>(r: PromiseSettledResult<T>): T | undefined => (r.status === 'fulfilled' ? r.value : undefined);

export function SetupChecklist() {
  const t = useT('simple');
  const session = useSession();
  const goals = useLook().prefs.goals;
  const admin = session.user.role === 'admin';
  const [facts, setFacts] = useState<SetupFacts | null>(null);
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(hideKey(session.locationId)) === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (hidden) return;
    let live = true;
    void Promise.allSettled([
      api.get<any>('/api/location'),
      api.get<any>('/api/ai-connections'),
      api.get<any>('/api/invoice-settings'),
      api.get<any>('/api/pay/providers'),
      api.get<any>('/api/me/2fa'),
    ]).then(([loc, ai, inv, pay, tfa]) => {
      if (!live) return;
      const eff = ok(ai)?.routing?.effective;
      const providers = ok(pay)?.providers;
      setFacts({
        goals,
        admin,
        location: ok(loc),
        ai: eff ? !!(eff.agent || eff.text) : undefined,
        invoice: ok(inv)?.settings,
        payments: Array.isArray(providers) ? providers.some((p: any) => p.ready) : undefined,
        twoFactor: ok(tfa) ? !!ok(tfa).enabled : undefined,
      });
    });
    return () => {
      live = false;
    };
  }, [session.locationId, hidden, goals.join(','), admin]); // eslint-disable-line react-hooks/exhaustive-deps
  if (hidden || !facts) return null;
  const steps = missingSetup(facts);
  if (!steps.length) return null;
  const TEXT: Record<SetupKey, [string, string]> = {
    company: [t('Complete your company details'), t('Name, email and address – they appear in emails, invoices and the legal notice.')],
    email: [t('Set up email sending'), t('No email goes out yet ("Only save"). Connect a mailbox or enter SMTP.')],
    ai: [t('Connect AI'), t('Enter an AI key so the assistant and agents can work.')],
    invoice: [t('Complete your invoice details'), t('Address and tax number – required on every invoice.')],
    payments: [t('Connect online payment'), t('Stripe, PayPal or Mollie, so customers can pay right away.')],
    twofactor: [t('Turn on two-factor login'), t('Protects your admin account with a code from an app.')],
  };
  const hide = () => {
    setHidden(true);
    try {
      localStorage.setItem(hideKey(session.locationId), '1');
    } catch {
      /* private mode: shows again next time */
    }
  };
  return (
    <div className="card setup-card" data-tour="settings-setup">
      <div className="setup-card-head">
        <h2>{t('What do I need to set up?')}</h2>
        <button type="button" className="icon-btn" onClick={hide} aria-label={t('Hide')} title={t('Hide')}>
          ✕
        </button>
      </div>
      <ol>
        {steps.map((s) => (
          <li key={s.key}>
            <Link to={s.to}>{TEXT[s.key][0]}</Link>
            <div className="muted small">{TEXT[s.key][1]}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { api, dt } from '../api';
import { Badge, Field, Input, Spinner, act, confirmAsk, toast, toastError, useLoad } from '../ui';
import { createPasskey, passkeyError, passkeysSupported } from '../webauthn';
import { ProviderIcon } from '../provider-icon';
import { tr, useT } from '../i18n';

const ts = tr('settings');

/** „Mein Konto“: linked sign-in accounts (Google, Microsoft, GitHub, Apple, SSO), passkeys, first password. */

export function PasskeyList({ onChange, compact }: { onChange?: () => void; compact?: boolean }) {
  const t = useT('settings');
  const list = useLoad(() => api.get<any[]>('/api/me/passkeys'), []);
  const [name, setName] = useState('');
  const [edit, setEdit] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    try {
      const o = await api.post('/api/me/passkeys/options');
      let credential;
      try {
        credential = await createPasskey(o.options);
      } catch (e) {
        throw new Error(passkeyError(e));
      }
      await api.post('/api/me/passkeys', { challenge_id: o.challenge_id, name, credential });
      toast(ts('Passkey saved'));
      setName('');
      await list.reload();
      onChange?.();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };
  const H = compact ? 'h3' : 'h2';
  return (
    <div data-tour="account-passkeys">
      <H>{t('Passkeys')}</H>
      <p className="muted small">{t('Sign in with your fingerprint, face or device PIN – without a password. A passkey works for the address you create it on ({host}).', { host: location.hostname })}</p>
      {!list.data ? (
        <Spinner />
      ) : (
        list.data.map((k) => (
          <div key={k.id} className="signin-row">
            <ProviderIcon icon="passkey" />
            <div className="signin-main">
              {edit && edit.id === k.id ? (
                <div className="row" style={{ gap: 6 }}>
                  <Input value={edit.name} onChange={(v) => setEdit({ id: k.id, name: v })} aria-label={t('Name')} autoFocus />
                  <button className="btn small" onClick={async () => (await act(() => api.patch(`/api/me/passkeys/${k.id}`, { name: edit.name }), t('Renamed'))) && (setEdit(null), list.reload())}>
                    {t('Save')}
                  </button>
                </div>
              ) : (
                <strong>{k.name}</strong>
              )}{' '}
              {k.backed_up && <Badge tone="blue">{t('synced')}</Badge>} {!k.here && <Badge>{k.rp_id}</Badge>}
              <div className="muted small">
                {t('created {date}', { date: dt(k.created_at) })}
                {k.last_used_at ? ` · ${t('last {date}', { date: dt(k.last_used_at) })}` : ''}
              </div>
            </div>
            {edit?.id !== k.id && (
              <span className="actions">
                <button className="btn small ghost" onClick={() => setEdit({ id: k.id, name: k.name })}>
                  {t('Rename')}
                </button>
                <button className="btn small ghost" onClick={async () => confirmAsk(t('Remove the passkey “{name}”?', { name: k.name })) && (await act(() => api.del(`/api/me/passkeys/${k.id}`), t('Removed'))) && list.reload()}>
                  {t('Remove')}
                </button>
              </span>
            )}
          </div>
        ))
      )}
      {passkeysSupported() ? (
        <div className="row" style={{ alignItems: 'flex-end', marginTop: 8 }}>
          <Field label={t('Name (optional)')}>
            <Input value={name} onChange={setName} placeholder={t('e.g. MacBook, iPhone')} />
          </Field>
          <button className="btn" disabled={busy} onClick={add} style={{ marginBottom: 12 }}>
            <ProviderIcon icon="passkey" size={16} /> {t('Add passkey')}
          </button>
        </div>
      ) : (
        <p className="muted small">{t('This browser cannot create passkeys. A current Chrome, Safari, Edge or Firefox can.')}</p>
      )}
    </div>
  );
}

export function SignInMethods() {
  const t = useT('settings');
  const data = useLoad(() => api.get<any>('/api/me/identities'), []);
  const [pw, setPw] = useState('');
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Back from linking at Google & Co. (or the app's Custom Tab finished): pick up the result.
  const poll = async () => {
    const r = await api.post('/api/auth/sso/poll').catch(() => null);
    if (r?.linked) {
      toast(ts('{provider} is linked', { provider: r.linked }));
      void data.reload();
    } else if (r?.error) toastError(new Error(r.error));
    return !!r?.pending;
  };
  useEffect(() => {
    void poll();
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const link = async (provider: string) => {
    const r = await act(() => api.post('/api/me/identities/link', { provider }));
    if (!r) return;
    location.href = r.url;
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(async () => {
      if (!(await poll()) && timer.current) clearInterval(timer.current);
    }, 2000);
  };

  if (!data.data) return <Spinner />;
  const d = data.data;
  return (
    <div data-tour="account-signin">
      <h2>{t('Sign in with')}</h2>
      {d.enforced && <p className="muted small">{t('Your company signs you in with “{provider}”.', { provider: d.enforced.label })}</p>}
      {d.identities.map((i: any) => (
        <div key={i.id} className="signin-row">
          <ProviderIcon icon={i.icon} />
          <div className="signin-main">
            <strong>{i.label}</strong> <span className="muted">{i.email}</span>
            <div className="muted small">
              {t('linked {date}', { date: dt(i.created_at) })}
              {i.last_login_at ? ` · ${t('last {date}', { date: dt(i.last_login_at) })}` : ''}
            </div>
          </div>
          <button className="btn small ghost" onClick={async () => confirmAsk(t('Disconnect {provider} ({email})?', { provider: i.label, email: i.email })) && (await act(() => api.del(`/api/me/identities/${i.id}`), t('Disconnected'))) && data.reload()}>
            {t('Disconnect')}
          </button>
        </div>
      ))}
      {!d.identities.length && <p className="muted small">{t('No account linked yet.')}</p>}
      {d.available.some((p: any) => !d.identities.some((i: any) => i.provider === p.id)) && (
        <div className="actions" style={{ marginTop: 8 }}>
          {d.available.filter((p: any) => !d.identities.some((i: any) => i.provider === p.id)).map((p: any) => (
            <button key={p.id} className="btn small secondary" onClick={() => link(p.id)}>
              <ProviderIcon icon={p.icon} size={15} /> {t('Link {provider}', { provider: p.label })}
            </button>
          ))}
        </div>
      )}
      {!d.password_set && (
        <div style={{ marginTop: 12 }}>
          <p className="muted small">{t('You sign in without a password so far. You can set one if you like.')}</p>
          <div className="row" style={{ alignItems: 'flex-end' }}>
            <Field label={t('Set a password')}>
              <Input type="password" value={pw} onChange={setPw} autoComplete="new-password" />
            </Field>
            <button className="btn secondary" style={{ marginBottom: 12 }} onClick={async () => (await act(() => api.post('/api/me/password/set', { password: pw }), t('Password saved'))) && (setPw(''), data.reload())}>
              {t('Save')}
            </button>
          </div>
        </div>
      )}
      <hr />
      <PasskeyList onChange={() => data.reload()} />
    </div>
  );
}

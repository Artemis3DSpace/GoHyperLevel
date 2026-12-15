import { useRef, useState } from 'react';
import { api, ApiError, dt } from '../api';
import { Icon } from '../icons';
import { useSession } from '../session';
import { Badge, Field, Input, Spinner, Textarea, act, confirmAsk, toast, toastError, useLoad } from '../ui';
import { useT } from '../i18n';

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;

/** Einstellungen → Mein Konto: the Android app – download link, paired phones (revoke), and for admins the APK upload. */
export function AppDevices() {
  // Part of Mein Konto: translated with it (settings catalog); the APK upload below stays German in phase 1.
  const t = useT('settings');
  const session = useSession();
  const admin = session.user.role === 'admin';
  const devices = useLoad(() => api.get<any[]>('/api/mobile/devices'), []);
  const release = useLoad(() => api.get<any>('/api/mobile/app').catch((e) => (e instanceof ApiError && e.status === 404 ? null : Promise.reject(e))), []);
  const revoke = async (d: any) => {
    if (!confirmAsk(t('Sign out “{name}”? The app on that device has to sign in again afterwards.', { name: d.name }))) return;
    if (await act(() => api.del(`/api/mobile/devices/${d.id}`), t('Device signed out'))) devices.reload();
  };
  return (
    <>
      <div className="app-card" data-tour="app-card">
        <Icon name="mobile" size={28} />
        <div style={{ flex: 1 }}>
          <strong>{t('App for your phone')}</strong>
          <div className="muted small">
            {release.data ? `${t('Android app')} ${release.data.version_name} · ${mb(release.data.size)}` : release.loading ? t('Android app') : t('The Android app has not been uploaded yet.')}
          </div>
        </div>
        <a className="btn small" href="/android" target="_blank" rel="noopener">
          <Icon name="download" /> {t('Get the app')}
        </a>
      </div>
      <h2 data-tour="app-devices">{t('Devices (app)')}</h2>
      {!devices.data ? (
        <Spinner />
      ) : !devices.data.length ? (
        <p className="muted small">{t('No phone paired with the app yet – install the app and sign in there.')}</p>
      ) : (
        devices.data.map((d) => (
          <div key={d.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div>
              {d.name} {d.platform && <Badge>{d.platform === 'android' ? 'Android' : d.platform}</Badge>}
              <div className="muted small">
                {d.app_version ? `App ${d.app_version} · ` : '' /* i18n-ignore */}
                {t('last {date}', { date: dt(d.last_used_at ?? d.created_at) })}
                {d.last_ip ? ` · ${d.last_ip}` : ''} · {t('paired {date}', { date: dt(d.created_at) })}
              </div>
            </div>
            <button className="btn small ghost" onClick={() => revoke(d)}>
              {t('Sign out')}
            </button>
          </div>
        ))
      )}
      {admin && <ApkUpload current={release.data} onDone={release.reload} />}
    </>
  );
}

/** Admins: upload a new signed APK (raw body) and set the App-Links certificate. */
function ApkUpload({ current, onDone }: { current: any; onDone: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ code: '', name: '', changelog: '' });
  const [busy, setBusy] = useState(false);
  const cfg = useLoad(() => (open ? api.get<any>('/api/agency/mobile-app') : Promise.resolve(null)), [open]);
  const [cert, setCert] = useState<string | null>(null);
  const upload = async () => {
    const apk = file.current?.files?.[0];
    if (!apk) return toastError(new Error('Please the APK-Choose file'));
    setBusy(true);
    try {
      const r = await fetch('/api/mobile/app', {
        method: 'PUT',
        headers: { 'x-pghl': '1', 'content-type': 'application/vnd.android.package-archive', 'x-version-code': f.code, 'x-version-name': f.name, 'x-changelog': encodeURIComponent(f.changelog) },
        body: apk,
        credentials: 'same-origin',
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || `Error ${r.status}`);
      toast(`Version ${data.version_name} is online`);
      setF({ code: '', name: '', changelog: '' });
      if (file.current) file.current.value = '';
      onDone();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };
  if (!open)
    return (
      <p>
        <button className="btn small secondary" onClick={() => setOpen(true)}>
          Upload new app version (Agency)
        </button>
      </p>
    );
  return (
    <div className="card" style={{ background: 'var(--bg)', marginTop: 12 }}>
      <h3>New app version</h3>
      <p className="muted small">
        Signed release APK from <code>{cfg.data?.effective_package_name ?? 'org.gohigh.android'}</code>. Appears immediately under <a href="/android">/android</a>; the app reports the update.
        {current ? ` Current: ${current.version_name} (${current.version_code}).` : ''}
      </p>
      <Field label="APK file">
        <input ref={file} type="file" accept=".apk,application/vnd.android.package-archive" />
      </Field>
      <div className="row">
        <Field label="Version code (versionCode)">
          <Input value={f.code} onChange={(v) => setF({ ...f, code: v })} inputMode="numeric" placeholder={current ? String(current.version_code + 1) : '1'} />
        </Field>
        <Field label="Version name">
          <Input value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="1.0.0" />
        </Field>
      </div>
      <Field label="What's new?">
        <Textarea value={f.changelog} onChange={(v) => setF({ ...f, changelog: v })} rows={3} />
      </Field>
      <button className="btn" disabled={busy || !f.code || !f.name} onClick={upload}>
        {busy ? 'Uploading…' : 'Upload'}
      </button>
      {cfg.data && (
        <>
          <hr />
          <Field label="App Links: SHA-256 of the signature certificate" hint={cfg.data.effective_cert_sha256.length ? `Active: ${cfg.data.effective_cert_sha256.join(', ')}` : 'None yet – App Links are disabled until you enter the fingerprint of your signing certificate.'}>
            <Input value={cert ?? cfg.data.cert_sha256} onChange={setCert} placeholder="AB:CD:EF:… (keytool -list -v -keystore …)" />
          </Field>
          <button
            className="btn small secondary"
            onClick={async () => {
              const r = await act(() => api.put('/api/agency/mobile-app', { cert_sha256: cert ?? cfg.data.cert_sha256 }), 'Saved');
              if (r) (cfg.setData(r), setCert(null));
            }}
          >
            Save
          </button>
        </>
      )}
    </div>
  );
}

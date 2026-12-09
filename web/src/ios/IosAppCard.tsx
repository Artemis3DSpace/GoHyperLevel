import { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { Badge, CodeBox } from '../ui';
import { OPEN_INSTALL } from './InstallSheet';
import { installMethod, iosVersion, isIosDevice, isStandalone } from './platform';
import { installSteps } from './install';
import './ios-sheet.css';
import { useT } from '../i18n';

/**
 * Einstellungen → Mein Konto → "iPhone & iPad": whether this device runs HyperLevel as an app, how to install it, what works there
 * (Mitteilungen live in the block below, with the explicit button). Honest about the limits: docs/ios-web-app.md.
 */
export function IosAppCard() {
  const t = useT('settings');
  const [info, setInfo] = useState<{ ios: boolean; ipad: boolean; standalone: boolean; version: string; badge: boolean; method: ReturnType<typeof installMethod> } | null>(null);
  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const v = iosVersion(nav);
    setInfo({
      ios: isIosDevice(nav),
      ipad: /iPad/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1),
      standalone: isStandalone(nav, (q) => matchMedia(q).matches),
      version: v ? `${v[0]}.${v[1]}` : '',
      badge: 'setAppBadge' in navigator,
      method: installMethod(nav),
    });
  }, []);
  if (!info) return null;
  const { ios, ipad, standalone } = info;
  return (
    <div data-tour="ios-app">
      <h2>
        <Smartphone size={18} style={{ verticalAlign: -3 }} /> iPhone & iPad {ios && standalone ? <Badge tone="green">{t('opened as an app')}</Badge> : ios ? <Badge>{t('in the browser')}</Badge> : null}
      </h2>
      {ios && standalone ? (
        <ul className="ios-facts">
          <li>
            {t('HyperLevel runs here as an app from the home screen: its own window, stays signed in, notifications possible.')}
            {info.version ? ` (iOS ${info.version})` : '' /* i18n-ignore */}
          </li>
          <li>{info.badge ? t('Number on the app icon: shown as soon as notifications are allowed.') : t('Number on the app icon: this iOS does not support it.')}</li>
          <li>{ipad ? t('iPad: sidebar, two-column views, keyboard shortcuts (⌘/) and pencil (Scribble) are on.') : t('Pull a page down from the top to reload it.')}</li>
        </ul>
      ) : (
        <>
          <p className="muted">
            {ios ? t('One tap to the home screen turns HyperLevel into an app – with notifications, a number on the icon and no browser bars.') : t('HyperLevel can be installed as an app on iPhone and iPad – without the App Store, with notifications and a number on the icon.')}
          </p>
          <ol className="ios-steps">
            {/* the steps of ios/install.ts are German message ids */}
            {installSteps(info.method ?? 'safari', ipad).map((s) => (
              <li key={s}>{t(s)}</li>
            ))}
          </ol>
          {!ios && (
            <>
              <p className="muted small">{t('Address to open on the iPhone or iPad (in Safari):')}</p>
              <CodeBox text={`${location.origin}/app`} />
            </>
          )}
          {ios && (
            <button className="btn small secondary" onClick={() => window.dispatchEvent(new Event(OPEN_INSTALL))}>
              {t('Show illustrated instructions')}
            </button>
          )}
        </>
      )}
    </div>
  );
}

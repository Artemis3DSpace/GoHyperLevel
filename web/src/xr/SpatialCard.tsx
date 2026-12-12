import { useEffect, useState } from 'react';
import { SPATIAL_MODES, type Prefs, type SpatialMode } from '../../../server/services/appearance-model';
import { Icon } from '../icons';
import { navigate } from '../ui';
import { spatialOf, update } from '../theme/store';
import { currentXr, hasWebGL2, xrSupport, type XrSupport } from './detect';
import { INSTALL_HINTS, hintFor } from './install';
import './card.css';

/**
 * Settings → Appearance → Spatial mode: the switch (Automatic / On / Off), what this device is, and the way to the rest of the XR
 * features (Workspace, Boards and Canvas in XR) and to installing the app on a headset. Never locked by an agency: it describes the
 * device a person wears, not the brand.
 */

const LABEL: Record<SpatialMode, [string, string]> = {
  auto: ['Automatic', 'On as soon as an XR device is detected (Apple Vision Pro, Meta Quest, Android XR).'],
  on: ['On', 'Always: large targets, more spacing, larger type, glass surfaces – including on a display headset.'],
  off: ['Off', 'Normal layout, even on an XR device.'],
};

export function SpatialCard({ p }: { p: Prefs }) {
  const device = currentXr();
  const [support, setSupport] = useState<XrSupport | null>(null);
  useEffect(() => {
    let live = true;
    void xrSupport().then((s) => live && setSupport(s));
    return () => {
      live = false;
    };
  }, []);
  const on = spatialOf(p);
  const mine = hintFor(device?.device ?? null);
  return (
    <div className="card ap-section" data-tour="appearance-spatial">
      <h2>
        Spatial mode <span className="badge blue">{on ? 'active' : 'off'}</span>
      </h2>
      <p className="muted small" style={{ marginTop: -4 }}>
        For glasses and headsets: usable with gaze and pinch or with controllers. Targets of at least 60 px, more spacing, larger type, a soft glow on look, nothing reachable only on hover – and glass surfaces whose text stays readable (contrast AA).
      </p>
      <div className="ap-seg" role="radiogroup" aria-label="Spatial mode">
        {SPATIAL_MODES.map((m) => (
          <button key={m} role="radio" aria-checked={p.spatial === m} className={p.spatial === m ? 'on' : ''} onClick={() => void update({ spatial: m })} data-tour={`spatial-${m}`}>
            {LABEL[m][0]}
          </button>
        ))}
      </div>
      <p className="muted small">{LABEL[p.spatial][1]}</p>
      <ul className="sp-facts small">
        <li>
          <Icon name="glasses" size={14} /> This device: {device ? <b>{device.label}</b> : 'no XR device detected'}
          {device && p.spatial === 'auto' ? ' – spatial mode is therefore on.' : ''}
        </li>
        <li>
          <Icon name="sparkles" size={14} /> WebXR session:{' '}
          {support === null
            ? 'checking …'
            : support.vr || support.ar
              ? <b>{[support.vr && 'VR', support.ar && 'AR'].filter(Boolean).join(' and ')} available</b>
              : 'not available – Boards and Canvas show the 3D preview in the browser' + (hasWebGL2() ? '' : ' (this browser also lacks WebGL2)')}
        </li>
      </ul>
      <div className="actions" style={{ marginTop: 10 }}>
        <button type="button" className="btn secondary" onClick={() => navigate('workspace')} data-tour="appearance-workspace">
          <Icon name="workspace" size={16} /> Open workspace
        </button>
        <button type="button" className="btn secondary" onClick={() => navigate('boards')}>
          <Icon name="boards" size={16} /> Boards: “Open in XR”
        </button>
      </div>
      <details className="sp-install" style={{ marginTop: 14 }} open={!!mine}>
        <summary>Install the app on the headset</summary>
        {(mine ? [mine, ...INSTALL_HINTS.filter((h) => h.id !== mine.id)] : INSTALL_HINTS).map((h) => (
          <div key={h.id} className={`sp-install-item${h === mine ? ' mine' : ''}`}>
            <b>{h.title}</b>
            <ol>
              {h.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        ))}
      </details>
    </div>
  );
}

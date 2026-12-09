import { useEffect, useState } from 'react';
import { api, amount, d } from '../api';
import { Badge, Check, Empty, Field, Input, Select, Spinner, Textarea, act, confirmAsk, useLoad } from '../ui';
import { ImagePicker } from './ContentKit';
import './FormsDepth.css';
import { getLocale, tr, useT } from '../i18n';
import { SOURCE_LOCALE } from '../i18n/registry';
import { SortableGrid } from '../sortable/Sortable';

/** Formulare: Layout & Ablauf, Design, Logik & Ergebnis, Spam-Schutz, Auswertung je Feld und Einsendungs-Details. Server: form-themes/-logic/-analytics/-captcha. */

type SetS = (patch: any) => void;

// --- layout & flow ------------------------------------------------------------------------------------------------------

export function FlowPanel({ s, setS }: { s: any; setS: SetS }) {
  const t = useT('forms');
  const typeform = s.mode === 'typeform';
  const w = s.welcome;
  return (
    <div className="card fd" data-tour="form-flow">
      <h2>{t('Layout & flow')}</h2>
      <Field label={t('Layout')}>
        <Select value={typeform ? 'typeform' : 'classic'} onChange={(v) => setS({ mode: v })} options={[['classic', t('Classic – all questions of a page one below the other')], ['typeform', t('One question after another – large, with keyboard and smooth transitions')]]} />
      </Field>
      {typeform && <p className="fd-hint">{t('Visitors use Enter (next), the letters A–Z for choice questions and Alt + arrow keys. Jumps (“logic”) then go from question to question.')}</p>}
      <Check checked={s.show_progress !== false} onChange={(v) => setS({ show_progress: v })} label={t('Show progress bar')} />
      {typeform && <Check checked={!!s.auto_advance} onChange={(v) => setS({ auto_advance: v })} label={t('Go to the next question automatically after a choice')} />}
      <Check checked={!!s.save_progress} onChange={(v) => setS({ save_progress: v })} label={t('Save progress – visitors can continue later')} />
      <hr />
      <Check checked={!!w} onChange={(v) => setS({ welcome: v ? { title: t('Welcome'), text: '', button: t('Let’s go') } : null })} label={t('Welcome screen before the first question')} />
      {w && (
        <>
          <Field label={t('Heading')}>
            <Input value={w.title} onChange={(v) => setS({ welcome: { ...w, title: v } })} maxLength={160} />
          </Field>
          <Field label={t('Text')}>
            <Textarea value={w.text} onChange={(v) => setS({ welcome: { ...w, text: v } })} rows={3} maxLength={1000} />
          </Field>
          <Field label={t('Button')}>
            <Input value={w.button} onChange={(v) => setS({ welcome: { ...w, button: v } })} maxLength={40} />
          </Field>
        </>
      )}
    </div>
  );
}

// --- scoring, variables, endings -------------------------------------------------------------------------------------------

type Ending = { var?: string; min?: number | null; max?: number | null; title: string; text: string; redirect_url?: string; tag?: string };

export function ScoringPanel({ s, setS, fields }: { s: any; setS: SetS; fields: any[] }) {
  const t = useT('forms');
  const vars: { name: string; formula: string }[] = s.variables ?? [];
  const endings: Ending[] = s.endings ?? [];
  const names = ['score', ...vars.map((v) => v.name), ...fields.filter((f) => f.type === 'calculator').map((f) => f.name)];
  const setEnd = (i: number, patch: Partial<Ending>) => setS({ endings: endings.map((e, k) => (k === i ? { ...e, ...patch } : e)) });
  const num = (v: string) => (v === '' ? null : Number(v));
  return (
    <div className="fd" data-tour="form-scoring">
      <div className="card">
        <h2>{t('Points & variables')}</h2>
        <p className="fd-hint">
          {/* i18n-ignore – the <code> examples stay as they are */}
          {t('Each option of a choice question can give points (on the field under “Points for scoring”), numbers can count with a weight. The sum is called')} <code>score</code>{t('. Your own variables calculate further with it, e.g.')} <code>score / 40 * 100</code>.
        </p>
        {vars.map((v, i) => (
          <div key={i} className="fd-jump">
            <Input value={v.name} onChange={(n) => setS({ variables: vars.map((x, k) => (k === i ? { ...x, name: n } : x)) })} placeholder="name" aria-label={t('Variable name')} style={{ maxWidth: 160 }} />
            <span>=</span>
            {/* i18n-ignore – a formula example */}
            <Input value={v.formula} onChange={(n) => setS({ variables: vars.map((x, k) => (k === i ? { ...x, formula: n } : x)) })} placeholder="score * 2" aria-label={t('Formula')} />
            <button type="button" className="icon-btn" aria-label={t('Remove variable')} onClick={() => setS({ variables: vars.filter((_x, k) => k !== i) })}>
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="btn small secondary" onClick={() => setS({ variables: [...vars, { name: `${t('value')}${vars.length + 1}`, formula: 'score' }] })}>
          {t('+ Variable')}
        </button>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h2>{t('Results')}</h2>
        <p className="fd-hint">{t('Depending on the value of a variable, visitors see a different result after submitting, get a tag or are redirected. The first matching row applies. In texts,')} <code>{'{{score}}'}</code> {t('inserts the value.')}</p>
        <Check checked={!!s.show_result} onChange={(v) => setS({ show_result: v })} label={t('Show computed values after submitting (points, variables)')} />
        {endings.map((e, i) => (
          <div key={i} className="fd-ending">
            <div className="fd-jump">
              <span>{t('If')}</span>
              <Select value={e.var || 'score'} onChange={(v) => setEnd(i, { var: v })} options={names} />
              <span>{t('from')}</span>
              <Input type="number" value={e.min ?? ''} onChange={(v) => setEnd(i, { min: num(v) })} placeholder="–" aria-label={t('from')} style={{ maxWidth: 90 }} />
              <span>{t('to')}</span>
              <Input type="number" value={e.max ?? ''} onChange={(v) => setEnd(i, { max: num(v) })} placeholder="–" aria-label={t('to')} style={{ maxWidth: 90 }} />
              <button type="button" className="icon-btn" aria-label={t('Remove result')} onClick={() => setS({ endings: endings.filter((_x, k) => k !== i) })}>
                ✕
              </button>
            </div>
            <Field label={t('Heading')}>
              <Input value={e.title} onChange={(v) => setEnd(i, { title: v })} maxLength={160} />
            </Field>
            <Field label={t('Text')}>
              <Textarea value={e.text} onChange={(v) => setEnd(i, { text: v })} rows={3} maxLength={2000} />
            </Field>
            <div className="grid2">
              <Field label={t('Redirect to (optional)')}>
                <Input value={e.redirect_url} onChange={(v) => setEnd(i, { redirect_url: v })} placeholder="https://…" />
              </Field>
              <Field label={t('Tag for the contact (optional)')}>
                <Input value={e.tag} onChange={(v) => setEnd(i, { tag: v })} placeholder={t('e.g. quiz:pro')} maxLength={80} />
              </Field>
            </div>
          </div>
        ))}
        <button type="button" className="btn small secondary" onClick={() => setS({ endings: [...endings, { var: 'score', min: null, max: null, title: '', text: '' }] })}>
          {t('+ Result')}
        </button>
        <p className="fd-hint" style={{ marginTop: 10 }}>
          {t('Workflows start with “Form scored” (')}<code>form.scored</code>{t(') and – for payment fields – “Form paid” (')}<code>form.paid</code>).
        </p>
      </div>
    </div>
  );
}

// --- design -------------------------------------------------------------------------------------------------------------------

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (c: number) => ((c / 255) <= 0.03928 ? c / 255 / 12.92 : (((c / 255) + 0.055) / 1.055) ** 2.4);
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
};
const HEX = /^#[0-9a-f]{6}$/i;
const ratio = (a: string, b: string) => {
  if (!HEX.test(a) || !HEX.test(b)) return 21;
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
};
const readable = (bg: string) => (ratio(bg, '#000000') >= ratio(bg, '#ffffff') ? '#000000' : '#ffffff');
/** Decimal comma and "12 %" in German (as before), "12.5" and "12%" in English. */
const de = () => getLocale() === SOURCE_LOCALE;
const dec = (n: number) => (de() ? String(n).replace('.', ',') : String(n));
const pct = (n: number | string) => (de() ? `${n} %` : `${n}%`);

function warnings(th: any): string[] {
  const t = tr('forms');
  const out: string[] = [];
  const onCard = ratio(th.text, th.card);
  if (onCard < 4.5) out.push(t('Text on card: contrast {ratio}:1 – at least 4.5:1 reads well.', { ratio: dec(onCard) }));
  if (!th.bg_image) {
    const onPage = ratio(th.text, th.background);
    if (onPage < 4.5) out.push(t('Text on background: contrast {ratio}:1 – at least 4.5:1 reads well.', { ratio: dec(onPage) }));
  }
  const btn = ratio(th.button_text || readable(th.color), th.color);
  if (btn < 4.5) out.push(t('Button: contrast {ratio}:1 – at least 4.5:1 reads well.', { ratio: dec(btn) }));
  const accent = ratio(th.color, th.card);
  if (accent < 3) out.push(t('Accent colour on card: contrast {ratio}:1 – at least 3:1 for highlights.', { ratio: dec(accent) }));
  return out;
}

const FONT_STACK: Record<string, string> = {
  system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", "Noto Serif", serif',
  rounded: 'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", "Nunito", system-ui, sans-serif',
  humanist: 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", sans-serif',
  mono: 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace',
};

function ThemePreview({ t: theme }: { t: any }) {
  const t = useT('forms');
  const btn = theme.button_text || readable(theme.color);
  return (
    <div
      className="fd-theme-preview"
      style={{ background: theme.bg_image ? `linear-gradient(rgba(0,0,0,${(theme.bg_overlay || 0) / 100}),rgba(0,0,0,${(theme.bg_overlay || 0) / 100})),url("${theme.bg_image}") center/cover` : theme.background, fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.system, textAlign: theme.align }}
      aria-label={t('Design preview')}
      role="img"
    >
      <div style={{ background: theme.card, color: theme.text, borderRadius: theme.radius, padding: 18 }}>
        <div style={{ fontSize: 12, opacity: 0.7 }}>1 → 3</div>
        <div style={{ height: 6, borderRadius: 99, background: `color-mix(in srgb, ${theme.text} 15%, ${theme.card})`, margin: '6px 0 14px' }}>
          <div style={{ width: '40%', height: '100%', borderRadius: 99, background: theme.color }} />
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 10 }}>{t('How can we help you?')}</div>
        <div style={{ border: `2px solid ${theme.color}`, borderRadius: theme.radius, padding: '10px 12px', marginBottom: 8 }}>{t('A · Advice')}</div>
        <div style={{ border: `1px solid color-mix(in srgb, ${theme.text} 25%, ${theme.card})`, borderRadius: theme.radius, padding: '10px 12px', marginBottom: 14 }}>{t('B · Quote')}</div>
        <span style={{ display: 'inline-block', background: theme.color, color: btn, borderRadius: theme.radius, padding: '10px 18px', fontWeight: 600 }}>{t('Next')}</span>
      </div>
    </div>
  );
}

export function DesignPanel({ f, s, setS, previewKey }: { f: any; s: any; setS: SetS; previewKey: number }) {
  const t = useT('forms');
  const themes = useLoad(() => api.get<{ presets: { key: string; label: string; theme: any }[]; fonts: { key: string; label: string }[] }>('/api/forms/themes'), []);
  const th = { ...(f.theme ?? {}), ...(s.theme ?? {}) };
  const set = (patch: any) => setS({ theme: { ...th, ...patch } });
  const warn = warnings(th);
  const color = (key: string, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input type="color" value={HEX.test(th[key]) ? th[key] : '#000000'} onChange={(e) => set({ [key]: e.target.value })} aria-label={label} className="fd-color" />
    </Field>
  );
  return (
    <div className="fd-design" data-tour="form-design">
      <div className="card fd">
        <h2>{t('Design')}</h2>
        <div className="fd-presets" role="group" aria-label={t('Design presets')}>
          {(themes.data?.presets ?? []).map((p) => (
            <button type="button" key={p.key} className={`fd-preset${th.preset === p.key ? ' on' : ''}`} onClick={() => setS({ theme: p.theme })} title={t(p.label)} aria-pressed={th.preset === p.key}>
              <span className="sw" style={{ background: p.theme.background }}>
                <i style={{ background: p.theme.card }} />
                <i style={{ background: p.theme.color }} />
              </span>
              {t(p.label)}
            </button>
          ))}
        </div>
        <div className="grid2">
          <Field label={t('Font')}>
            <Select value={th.font} onChange={(v) => set({ font: v })} options={(themes.data?.fonts ?? [{ key: 'system', label: t('System font') }]).map((x) => [x.key, t(x.label)] as [string, string])} />
          </Field>
          <Field label={t('Alignment')}>
            <Select value={th.align} onChange={(v) => set({ align: v })} options={[['left', t('Left-aligned')], ['center', t('Centred')]]} />
          </Field>
        </div>
        <div className="fd-colors">
          {color('color', t('Accent (buttons, selection)'))}
          {color('text', t('Text'))}
          {color('card', t('Card / question'))}
          {color('background', t('Background'))}
        </div>
        <div className="grid2">
          <Field label={t('Button text')} hint={t('Automatically black or white, whichever reads better.')}>
            <div className="row" style={{ alignItems: 'center', gap: 8 }}>
              <input type="color" value={HEX.test(th.button_text) ? th.button_text : readable(th.color)} onChange={(e) => set({ button_text: e.target.value })} aria-label={t('Button text')} className="fd-color" />
              {th.button_text && (
                <button type="button" className="btn small ghost" onClick={() => set({ button_text: '' })}>
                  {t('automatic')}
                </button>
              )}
            </div>
          </Field>
          <Field label={t('Rounding: {n} px', { n: th.radius })}>
            <input type="range" min={0} max={28} value={th.radius} onChange={(e) => set({ radius: Number(e.target.value) })} aria-label={t('Rounding')} />
          </Field>
        </div>
        <Field label={t('Background image (optional)')}>
          <ImagePicker value={th.bg_image} onChange={(v) => set({ bg_image: v })} />
        </Field>
        {th.bg_image && (
          <Field label={t('Darken: {n}%', { n: th.bg_overlay })} hint={t('Makes text on the image easier to read.')}>
            <input type="range" min={0} max={80} value={th.bg_overlay} onChange={(e) => set({ bg_overlay: Number(e.target.value) })} aria-label={t('Darken')} />
          </Field>
        )}
        {warn.length > 0 && (
          <div className="fd-note" role="status">
            <b>{t('Readability')}</b>
            <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {warn.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div>
        <ThemePreview t={th} />
        <p className="muted small">{t('The preview shows colours, font and rounding right away. The real form (after saving):')}</p>
        <iframe key={previewKey} className="preview-frame" src={`/f/${f.id}`} title={t('Form preview')} />
      </div>
    </div>
  );
}

// --- spam protection ----------------------------------------------------------------------------------------------------------

export function SecurityPanel({ s, setS, onKeys }: { s: any; setS: SetS; onKeys: () => void }) {
  const t = useT('forms');
  const st = useLoad(() => api.get<{ configured: boolean; site_key: string; secret_hint: string; forms: number }>('/api/forms/captcha'), []);
  const [site, setSite] = useState('');
  const [secret, setSecret] = useState('');
  useEffect(() => {
    if (st.data) setSite(st.data.site_key);
  }, [st.data?.site_key]);
  const c = st.data;
  const save = async () => {
    const r = await act(() => api.put('/api/forms/captcha', { site_key: site, secret_key: secret }), t('Turnstile keys saved'));
    if (r) (setSecret(''), await st.reload(), onKeys());
  };
  return (
    <div className="card fd" data-tour="form-security">
      <h2>{t('Spam protection')}</h2>
      <p className="fd-hint">{t('A hidden honeypot field is always active – it costs visitors nothing. In addition you can turn on Cloudflare Turnstile, an unobtrusive captcha with your own Cloudflare keys.')}</p>
      <Check checked={!!s.captcha?.enabled} onChange={(v) => setS({ captcha: { enabled: v } })} label={t('Require Turnstile for this form')} />
      {s.captcha?.enabled && !c?.configured && <div className="fd-note">{t('For this, first enter the keys below.')}</div>}
      <hr />
      <h3 style={{ margin: '0 0 6px' }}>{t('Turnstile keys (for all forms of this client)')}</h3>
      {!c ? (
        <Spinner />
      ) : (
        <>
          <div className="grid2">
            <Field label={t('Site key')} hint={t('Found in the Cloudflare dashboard under Turnstile.')}>
              {/* i18n-ignore – the shape of a key */}
              <Input value={site} onChange={setSite} placeholder="0x4AAAAAAA…" autoComplete="off" />
            </Field>
            <Field label={t('Secret key')} hint={c.configured ? t('Saved ({hint}). Leave empty to keep it.', { hint: c.secret_hint }) : t('Stored encrypted and never shown again.')}>
              <Input type="password" value={secret} onChange={setSecret} placeholder={c.configured ? '••••••••' : ''} autoComplete="new-password" />
            </Field>
          </div>
          <div className="actions">
            <button className="btn" disabled={!site.trim() || (!c.configured && !secret.trim())} onClick={save}>
              {t('Save keys')}
            </button>
            {c.configured && (
              <button
                className="btn ghost danger-text"
                onClick={async () => confirmAsk(t('Remove the keys? Turnstile is then turned off in all forms.')) && (await act(() => api.del('/api/forms/captcha'), t('Keys removed'))) && (setSecret(''), await st.reload(), setS({ captcha: { enabled: false } }), onKeys())}
              >
                {t('Remove keys')}
              </button>
            )}
          </div>
        </>
      )}
      <p className="fd-hint" style={{ marginTop: 12 }}>
        {t('Privacy: Turnstile loads a script from')} <code>challenges.cloudflare.com</code> {t('and sends the IP address to Cloudflare. Add it to your cookie/consent banner (category “necessary” or security) and to your privacy policy. If Cloudflare cannot be reached, the form accepts nothing (no silent pass-through).')}
      </p>
    </div>
  );
}

// --- analytics ------------------------------------------------------------------------------------------------------------------

type Report = {
  days: number;
  submissions: number;
  totals: { opened: number; started: number; submitted: number; completion_percent: number; abandon_percent: number; avg_submit_seconds: number };
  fields: { id: string; label: string; type: string; position: number; views: number; answered: number; answer_percent: number; dropoffs: number; dropoff_percent: number; avg_seconds: number }[];
  funnel: { step: string; field?: string; count: number; percent: number }[];
  worst_dropoff: { id: string; label: string; count: number } | null;
  slowest: { id: string; label: string; seconds: number } | null;
  daily: { day: string; opened: number; submitted: number }[];
};

const secs = (n: number) => {
  const t = tr('forms');
  return n >= 60 ? t('{m} min {s} s', { m: Math.floor(n / 60), s: Math.round(n % 60) }) : `${dec(Math.round(n * 10) / 10)} s`;
};

export function FormAnalytics({ id }: { id: string }) {
  const t = useT('forms');
  const [days, setDays] = useState('30');
  const r = useLoad(() => api.get<Report>(`/api/forms/${id}/analytics?days=${days}`), [id, days]);
  const a = r.data;
  if (!a) return r.error ? <Empty>{r.error}</Empty> : <Spinner />;
  const tot = a.totals;
  const maxDay = Math.max(1, ...a.daily.map((x) => x.opened));
  return (
    <div className="fd" data-tour="form-analytics">
      <div className="fd-bar">
        <div style={{ width: 190 }}>
          <Select value={days} onChange={setDays} options={[['7', t('Last 7 days')], ['30', t('Last 30 days')], ['90', t('Last 90 days')], ['180', t('Last 180 days')]]} />
        </div>
        <span className="grow" />
        <button className="btn ghost danger-text" onClick={async () => confirmAsk(t('Delete all view data of this form? The submissions stay.')) && (await act(() => api.del(`/api/forms/${id}/analytics`), t('Analytics reset'))) && void r.reload()}>
          {t('Reset analytics')}
        </button>
      </div>
      <SortableGrid id="form.analytics" className="fd-stats">
        <div className="fd-stat"><b>{tot.opened}</b><span>{t('Views')}</span></div>
        <div className="fd-stat"><b>{tot.started}</b><span>{t('started')}</span></div>
        <div className="fd-stat"><b>{tot.submitted}</b><span>{t('submitted')}</span></div>
        <div className="fd-stat"><b>{pct(tot.completion_percent)}</b><span>{t('Completion rate')}</span></div>
        <div className="fd-stat"><b>{pct(tot.abandon_percent)}</b><span>{t('Drop-off')}</span></div>
        <div className="fd-stat"><b>{tot.avg_submit_seconds ? secs(tot.avg_submit_seconds) : '–'}</b><span>{t('avg. time to submit')}</span></div>
      </SortableGrid>
      {!tot.opened ? (
        <Empty>{t('No views in this period yet. The analytics fill up as soon as visitors open the form.')}</Empty>
      ) : (
        <>
          {(a.worst_dropoff || a.slowest) && (
            <div className="fd-note ok">
              {a.worst_dropoff && <div>{t('Most drop off at “{label}” ({n}×).', { label: a.worst_dropoff.label, n: a.worst_dropoff.count })}</div>}
              {a.slowest && <div>{t('“{label}” takes longest (avg. {time}).', { label: a.slowest.label, time: secs(a.slowest.seconds) })}</div>}
            </div>
          )}
          <h3>{t('Funnel')}</h3>
          <div className="fd-funnel">
            {a.funnel.map((x, i) => (
              <div key={`${i}-${x.step}`} className="fd-frow">
                <span className="lbl" title={x.field ? x.step : t(x.step)}>{x.field ? x.step : t(x.step)}</span>
                <div className="bar"><span style={{ width: `${x.percent}%` }} /></div>
                <span className="n">{x.count} <span className="muted small">({pct(x.percent)})</span></span>
              </div>
            ))}
          </div>
          <h3>{t('Per question')}</h3>
          <div className="table-wrap">
            <table className="t">
              <thead>
                <tr><th>#</th><th>{t('Question')}</th><th className="num">{t('Seen')}</th><th className="num">{t('Answered')}</th><th className="num">{t('Dropped here')}</th><th className="num">{t('Avg. time')}</th></tr>
              </thead>
              <tbody>
                {a.fields.map((x) => (
                  <tr key={x.id}>
                    <td>{x.position}</td>
                    <td>{x.label}</td>
                    <td className="num">{x.views}</td>
                    <td className="num">{x.answered} <span className="muted small">({pct(x.answer_percent)})</span></td>
                    <td className="num">{x.dropoffs ? <Badge tone={x.dropoff_percent >= 25 ? 'red' : x.dropoff_percent >= 10 ? 'yellow' : 'gray'}>{x.dropoffs} ({pct(x.dropoff_percent)})</Badge> : '–'}</td>
                    <td className="num">{x.avg_seconds ? secs(x.avg_seconds) : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {a.daily.length > 1 && (
            <>
              <h3>{t('Per day')}</h3>
              <div className="fd-days" role="img" aria-label={t('Views and submissions per day')}>
                {a.daily.map((x) => (
                  <div key={x.day} title={t('{day}: {opened} views, {submitted} submissions', { day: d(x.day), opened: x.opened, submitted: x.submitted })}>
                    <i style={{ height: `${(x.opened / maxDay) * 100}%` }} />
                    <i className="done" style={{ height: `${(x.submitted / maxDay) * 100}%` }} />
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
      <p className="fd-hint">{t('Counted in a privacy-friendly way: without cookies and without IP addresses, with a random visit ID per view. “Do Not Track” and “Global Privacy Control” are respected. View data is deleted after 180 days.')}</p>
    </div>
  );
}

// --- submissions ----------------------------------------------------------------------------------------------------------------

/** Score, ending and payment of one submission, as small badges under the answers. */
export function SubmissionExtras({ meta }: { meta: any }) {
  const t = useT('forms');
  const score = meta?.score;
  const pay = meta?.payment;
  if (!score && !pay) return null;
  return (
    <div className="fd-sub-extra">
      {score?.values && Object.entries(score.values).map(([k, v]) => <Badge key={k} tone="blue">{k === 'score' ? t('Points') : k}: {dec(Math.round(Number(v) * 100) / 100)}</Badge>)}
      {score?.ending && <Badge tone="purple">{score.ending}</Badge>}
      {pay && (
        <Badge tone={pay.status === 'paid' ? 'green' : 'yellow'}>
          {pay.status === 'paid' ? t('Paid') : t('Payment pending')}: {pay.product} · {amount((pay.amount_cents ?? 0) / 100, pay.currency)}
        </Badge>
      )}
      {meta?.duration_ms ? <span className="muted small">{t('filled in in {time}', { time: secs(meta.duration_ms / 1000) })}</span> : null}
    </div>
  );
}


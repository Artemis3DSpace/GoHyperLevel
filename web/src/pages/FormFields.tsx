import { useState } from 'react';
import { api, money } from '../api';
import { Badge, Check, Empty, Field, Input, Modal, Select, Spinner, act, navigate, useLoad } from '../ui';
import { ImagePicker } from './ContentKit';
import './FormsDepth.css';
import { tr, useT } from '../i18n';

/** Formulare: Optionen je Feldtyp (Sterne, Skala, Bildauswahl, Punkte, Zahlung, Rechner), Sprünge und die Vorlagen-Galerie. Server: services/form-fields.ts, form-logic.ts. */

const SCORABLE = ['select', 'radio', 'checkbox', 'picture_choice'];
const NUMERIC = ['number', 'rating', 'nps', 'scale'];
const ASKED = (t: string) => !['heading', 'page_break', 'hidden', 'calculator'].includes(t);

// German labels (message ids of the forms catalog), shown through t()
export const RULE_OPS: [string, string][] = [
  ['eq', 'is'],
  ['neq', 'is not'],
  ['contains', 'contains'],
  ['gt', 'is greater than'],
  ['gte', 'is at least'],
  ['lt', 'is less than'],
  ['lte', 'is at most'],
  ['filled', 'is filled in'],
  ['empty', 'is empty'],
];
const NO_VALUE = ['filled', 'empty'];

/** Options of one field that depend on its type. `setField` merges a patch into the field. */
const varName = (name: string) => {
  const v = String(name ?? '').replace(/[^A-Za-z0-9_]/g, '_');
  return /^[0-9]/.test(v) ? `_${v}` : v;
};

export function FieldOptions({ field, setField, capabilities, fields = [], variables = [] }: { field: any; setField: (p: any) => void; capabilities?: { stripe?: boolean }; fields?: any[]; variables?: { name: string }[] }) {
  const t = useT('forms');
  const products = useLoad(() => (field.type === 'payment' ? api.get<any[]>('/api/products') : Promise.resolve([])), [field.type]);
  const ty: string = field.type;
  const options: string[] = (field.options ?? []).map((o: string) => o).filter((o: string) => o.trim());
  const [open, setOpen] = useState(false);
  return (
    <div className="fd">
      {ASKED(ty) && (
        <Field label={t('Note below the question (optional)')}>
          <Input value={field.hint} onChange={(v) => setField({ hint: v })} maxLength={300} />
        </Field>
      )}
      {ty === 'rating' && (
        <Field label={t('Number of stars')}>
          <Select value={String(field.max ?? 5)} onChange={(v) => setField({ max: Number(v) })} options={[3, 4, 5, 6, 7, 8, 9, 10].map((n) => [String(n), t.plural(n, { other: '{n} stars' })] as [string, string])} />
        </Field>
      )}
      {ty === 'nps' && <p className="fd-hint">{t('Scale from 0 (“not at all likely”) to 10. In the analytics, 9–10 count as promoters and 0–6 as detractors.')}</p>}
      {(ty === 'scale' || ty === 'nps') && (
        <div className="grid2">
          <Field label={t('Left label')}>
            <Input value={field.labels?.[0]} onChange={(v) => setField({ labels: [v, field.labels?.[1] ?? ''] })} placeholder={ty === 'nps' ? t('Unlikely') : t('does not apply')} maxLength={60} />
          </Field>
          <Field label={t('Right label')}>
            <Input value={field.labels?.[1]} onChange={(v) => setField({ labels: [field.labels?.[0] ?? '', v] })} placeholder={ty === 'nps' ? t('Very likely') : t('applies')} maxLength={60} />
          </Field>
        </div>
      )}
      {ty === 'scale' && (
        <>
          <div className="grid3">
            <Field label={t('From')}>
              <Input type="number" value={field.min ?? 1} onChange={(v) => setField({ min: Number(v) })} />
            </Field>
            <Field label={t('To')}>
              <Input type="number" value={field.max ?? 10} onChange={(v) => setField({ max: Number(v) })} />
            </Field>
            <Field label={t('Step')}>
              <Input type="number" min={1} value={field.step ?? 1} onChange={(v) => setField({ step: Math.max(1, Number(v) || 1) })} />
            </Field>
          </div>
          <Field label={t('Appearance')}>
            <Select value={field.style ?? 'buttons'} onChange={(v) => setField({ style: v })} options={[['buttons', t('Row of numbers to tap')], ['slider', t('Slider')]]} />
          </Field>
        </>
      )}
      {ty === 'number' && (
        <div className="grid2">
          <Field label={t('Minimum (optional)')}>
            <Input type="number" value={field.min ?? ''} onChange={(v) => setField({ min: v === '' ? undefined : Number(v) })} />
          </Field>
          <Field label={t('Maximum (optional)')}>
            <Input type="number" value={field.max ?? ''} onChange={(v) => setField({ max: v === '' ? undefined : Number(v) })} />
          </Field>
        </div>
      )}
      {ty === 'picture_choice' && (
        <>
          <Check checked={!!field.multiple} onChange={(v) => setField({ multiple: v })} label={t('Allow several pictures')} />
          {options.length ? (
            <Field label={t('Picture per option')} hint={t('The options are above (one per line). Pictures: an https:// address or uploaded.')}>
              <div className="fd-rows">
                {options.map((o, i) => (
                  <div key={`${i}-${o}`} className="fd-row">
                    <b className="fd-opt">{o}</b>
                    <ImagePicker value={field.images?.[i] ?? ''} onChange={(v) => setField({ images: options.map((_x, k) => (k === i ? v : field.images?.[k] ?? '')) })} />
                  </div>
                ))}
              </div>
            </Field>
          ) : (
            <p className="fd-hint">{t('Enter the options above, then you can give each one a picture.')}</p>
          )}
        </>
      )}
      {ty === 'ranking' && <p className="fd-hint">{t('Visitors drag the options (above, one per line) into their order – or move them with the arrow keys.')}</p>}
      {ty === 'signature' && <p className="fd-hint">{t('A drawn signature as an image (PNG, up to 200 KB). You see it with the submission.')}</p>}
      {ty === 'date_range' && <p className="fd-hint">{t('Two dates: from and to. In formulas it counts as the number of days (including both days).')}</p>}
      {ty === 'payment' && (
        <>
          <Field label={t('Product to be paid')} hint={t('You create products under Revenue → Products. After submitting, visitors go to the Stripe payment page.')}>
            <Select value={field.product_id} onChange={(v) => setField({ product_id: v })} placeholder={t('– choose a product –')} options={(products.data ?? []).map((p) => [p.id, `${p.name} · ${money(p.price_cents, p.currency)}${p.recurring ? ' / ' + (p.recurring === 'month' ? t('Month') : t('Year')) : ''}`])} />
          </Field>
          {!capabilities?.stripe && <div className="fd-note">{t('Stripe is not connected yet (Settings → Stripe). Until then the submission is saved but nothing is paid.')}</div>}
          {!field.product_id && <div className="fd-note">{t('Without a product the form does not know what is to be paid.')}</div>}
        </>
      )}
      {ty === 'calculator' && (
        <>
          <Field label={t('Formula')} hint={t('Calculates with the field keys of the other questions (the buttons below insert them), e.g. quantity * 12.5 – or with the variables under “Points & result”.')}>
            <Input value={field.formula} onChange={(v) => setField({ formula: v })} placeholder={t('quantity * price * 1.19')} maxLength={300} />
          </Field>
          <div className="fd-chips" role="group" aria-label={t('Available values')} style={{ marginBottom: 8 }}>
            {[
              ...fields.filter((x) => x.id !== field.id && ['number', 'rating', 'nps', 'scale', 'select', 'radio', 'checkbox', 'picture_choice', 'date_range', 'calculator'].includes(x.type)).map((x) => ({ key: varName(x.name), label: x.label || x.name })),
              { key: 'score', label: t('Score') },
              ...variables.filter((v) => v.name).map((v) => ({ key: v.name, label: `Variable ${v.name}` })),
            ].map((c) => (
              <button type="button" key={c.key} className="fd-chip" title={c.label} onClick={() => setField({ formula: `${field.formula ?? ''}${field.formula && !/[\s(]$/.test(field.formula) ? ' ' : ''}${c.key}` })}>
                {c.key}
              </button>
            ))}
          </div>
          <Field label={t('Display')}>
            <Select value={field.format ?? 'number'} onChange={(v) => setField({ format: v })} options={[['number', t('Number')], ['currency', t('Euro amount')], ['percent', t('Percent')]]} />
          </Field>
          <p className="fd-hint">
            {/* i18n-ignore – the <code> operators stay as they are */}
            {t('Operators + − * / %, brackets, comparisons (')}<code>==</code> <code>&lt;</code> <code>&gt;=</code> …), <code>&amp;&amp;</code> <code>||</code>, <code>{t('condition ? then : else')}</code> {t('and min, max, sum, avg, round, floor, ceil, abs, sqrt, pow and if(condition, then, else). Decimals with a point or a comma; separate function arguments with “, ” (comma and space).')} <code>score</code> {t('is the score. The result shows live below the question.')}
          </p>
        </>
      )}
      {(SCORABLE.includes(ty) || NUMERIC.includes(ty)) && (
        <details className="fd-score" open={open || !!field.points || field.weight !== undefined} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
          <summary>{t('Points for scoring')}</summary>
          {SCORABLE.includes(ty) &&
            (options.length ? (
              <div className="fd-rows">
                {options.map((o) => (
                  <div key={o} className="fd-row">
                    <span className="fd-opt">{o}</span>
                    <input
                      type="number"
                      aria-label={t('Points for {option}', { option: o })}
                      value={field.points?.[o] ?? ''}
                      placeholder="0"
                      onChange={(e) => {
                        const next = { ...(field.points ?? {}) };
                        if (e.target.value === '' || Number(e.target.value) === 0) delete next[o];
                        else next[o] = Number(e.target.value);
                        setField({ points: Object.keys(next).length ? next : undefined });
                      }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="fd-hint">{t('Enter options first.')}</p>
            ))}
          {NUMERIC.includes(ty) && (
            <Field label={t('Weight of the number in the score')} hint={t('Answer × weight is added to the points. Empty: does not count.')}>
              <Input type="number" value={field.weight ?? ''} onChange={(v) => setField({ weight: v === '' ? undefined : Number(v) })} placeholder={t('does not count')} />
            </Field>
          )}
          <p className="fd-hint">{t('In formulas and results the score is called')} <code>score</code>.</p>
        </details>
      )}
    </div>
  );
}

// --- logic jumps ------------------------------------------------------------------------------------------------------

/** Where a jump from the field at `index` may go: later questions (one-question mode) or later pages (classic), or the end. */
function targets(fields: any[], index: number, mode: string): [string, string][] {
  const t = tr('forms');
  const out: [string, string][] = [];
  if (mode === 'typeform') {
    for (const f of fields.slice(index + 1)) if (!['heading', 'page_break', 'hidden'].includes(f.type)) out.push([f.id, f.label || f.name]);
  } else {
    // Pages as the server numbers them: the non-empty stretches between page breaks, counted from 1.
    const pages: { first: string }[][] = [[]];
    let mine = 0;
    fields.forEach((f, i) => {
      if (f.type === 'page_break') pages.push([]);
      else pages[pages.length - 1].push({ first: f.label || f.name });
      if (i === index) mine = pages.length - 1;
    });
    let n = 0;
    pages.forEach((p, k) => {
      if (!p.length) return;
      n++;
      if (k > mine) out.push([`page:${n}`, t('Page {n}: {first}', { n, first: p[0].first })]);
    });
  }
  out.push(['end', t('End (submit)')]);
  return out;
}

export function JumpsEditor({ field, index, fields, mode, onChange }: { field: any; index: number; fields: any[]; mode: string; onChange: (jumps: any[]) => void }) {
  const t = useT('forms');
  if (['heading', 'page_break', 'hidden', 'calculator', 'payment', 'file', 'signature'].includes(field.type)) return null;
  const jumps: any[] = field.jumps ?? [];
  const opts = targets(fields, index, mode);
  const set = (i: number, patch: any) => onChange(jumps.map((j, k) => (k === i ? { ...j, ...patch } : j)));
  const choices: string[] = (field.options ?? []).filter((o: string) => o.trim());
  return (
    <div className="fd" data-tour="form-jumps">
      <div className="fd-title">{t('Jumps (logic)')}</div>
      {!jumps.length && <p className="fd-hint">{t('Without a jump it goes to the next question. With a jump an answer leads straight to a later question – or to the end.')}</p>}
      {jumps.map((j, i) => (
        <div key={i} className="fd-jump">
          <span>{t('If the answer')}</span>
          <Select value={j.op} onChange={(v) => set(i, { op: v })} options={RULE_OPS.map(([k, l]) => [k, t(l)] as [string, string])} />
          {!NO_VALUE.includes(j.op) && (choices.length ? <Select value={j.value} onChange={(v) => set(i, { value: v })} placeholder={t('– value –')} options={choices} /> : <Input value={j.value} onChange={(v) => set(i, { value: v })} placeholder={t('Value')} />)}
          <span>{t('then go to')}</span>
          <Select value={j.goto} onChange={(v) => set(i, { goto: v })} options={opts} />
          <button type="button" className="icon-btn" aria-label={t('Remove jump')} onClick={() => onChange(jumps.filter((_x, k) => k !== i))}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn small secondary" disabled={opts.length < 1} onClick={() => onChange([...jumps, { op: 'eq', value: choices[0] ?? '', goto: opts[0][0] }])}>
        {t('+ Jump')}
      </button>
      {mode !== 'typeform' && <p className="fd-hint">{t('In the classic layout you jump from page to page (page break between the questions). For jumps from question to question choose the layout “One question after another”.')}</p>}
    </div>
  );
}

// --- template gallery -----------------------------------------------------------------------------------------------------

type Card = { id: string; name: string; category: string; description: string; kind: string; mode: string; needs_product: boolean; fields: number; features: string[] };

export function TemplateGallery({ onClose }: { onClose: () => void }) {
  const t = useT('forms');
  const list = useLoad(() => api.get<{ categories: string[]; templates: Card[] }>('/api/forms/templates'), []);
  const products = useLoad(() => api.get<any[]>('/api/products').catch(() => []), []);
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<Card | null>(null);
  const [product, setProduct] = useState('');
  const [busy, setBusy] = useState(false);
  const use = async (c: Card) => {
    setBusy(true);
    const r = await act(() => api.post<{ id: string }>(`/api/forms/templates/${c.id}/use`, c.needs_product ? { product_id: product } : {}), t('Form created from the template'));
    setBusy(false);
    if (r) (onClose(), navigate(`forms/${r.id}`));
  };
  const rows = (list.data?.templates ?? []).filter((c) => (!cat || c.category === cat) && (!q.trim() || `${c.name} ${c.description} ${c.category} ${t(c.category)}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <Modal title={t('Form templates')} onClose={onClose} wide>
      <div className="fd">
        <div className="fd-bar">
          <div className="grow" style={{ minWidth: 180 }}>
            <Input value={q} onChange={setQ} placeholder={t('Search templates …')} aria-label={t('Search templates')} autoFocus />
          </div>
        </div>
        <div className="fd-chips" role="group" aria-label={t('Category')}>
          <button type="button" className={`fd-chip${!cat ? ' on' : ''}`} onClick={() => setCat('')}>
            {t('All')}
          </button>
          {(list.data?.categories ?? []).map((c) => (
            <button type="button" key={c} className={`fd-chip${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>
              {t(c)}
            </button>
          ))}
        </div>
        {!list.data ? (
          <Spinner />
        ) : !rows.length ? (
          <Empty>{t('No matching template.')}</Empty>
        ) : (
          <div className="fd-grid">
            {rows.map((c) => (
              <div key={c.id} className="fd-card">
                <div className="fd-card-head">
                  <h3>{t(c.name)}</h3>
                  <Badge tone={c.mode === 'typeform' ? 'purple' : 'gray'}>{c.mode === 'typeform' ? t('Question by question') : t('Classic')}</Badge>
                </div>
                <p className="muted small">{t(c.description)}</p>
                <div className="fd-feat">
                  <Badge>{t.plural(c.fields, { other: '{n} fields' })}</Badge>
                  {c.features.map((f) => (
                    <Badge key={f} tone="blue">
                      {t(f)}
                    </Badge>
                  ))}
                </div>
                <button className="btn small" style={{ marginTop: 'auto' }} onClick={() => (c.needs_product ? (setPick(c), setProduct('')) : void use(c))} disabled={busy}>
                  {t('Use template')}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {pick && (
        <Modal title={t('{name}: choose a product', { name: pick.name })} onClose={() => setPick(null)}>
          <p className="muted" style={{ marginTop: 0 }}>
            {t('This template contains a payment field. Which product should be paid?')}
          </p>
          {products.data?.length ? (
            <Select value={product} onChange={setProduct} placeholder={t('– choose a product –')} options={products.data.map((p) => [p.id, `${p.name} · ${money(p.price_cents, p.currency)}`])} />
          ) : (
            <p className="muted small">{t('First create a product under Revenue → Products.')}</p>
          )}
          <div className="actions" style={{ marginTop: 12 }}>
            <button className="btn" disabled={!product || busy} onClick={() => void use(pick)}>
              {t('Create form')}
            </button>
          </div>
        </Modal>
      )}
    </Modal>
  );
}


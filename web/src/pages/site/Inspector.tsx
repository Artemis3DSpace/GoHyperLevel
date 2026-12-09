import { useState, type ReactNode } from 'react';
import { Check, Field, Input, Select, Tabs } from '../../ui';
import { BLOCKS, type BlockSpec } from './blocks';
import { ColorField, FieldInput, ImageField, resolveColor, useSite } from './Fields';
import { contrast } from './contrast';
import { evenCols, kindOf, type Block } from './model';
import { SECTION_PRESETS } from './model';
import { useT } from '../../i18n';

type Patch = Record<string, any>;
/** German labels (message ids of the sites catalog), shown through t(). */
const DEVICES: [string, string][] = [['desktop', 'Desktop'], ['tablet', 'Tablet'], ['phone', 'Phone']];

/** A number that may be empty (= not set). */
function Num({ value, onChange, min, max, placeholder, label }: { value: unknown; onChange: (v: number | undefined) => void; min?: number; max?: number; placeholder?: string; label?: string }) {
  return <input type="number" inputMode="numeric" min={min} max={max} placeholder={placeholder} aria-label={label} value={value === undefined || value === null || value === '' ? '' : Number(value)} onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />;
}

const clean = (o: Record<string, any>) => {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(o)) {
    const inner = v && typeof v === 'object' ? clean(v) : v;
    if (inner !== undefined && inner !== '' && !(typeof inner === 'object' && !Object.keys(inner).length)) out[k] = inner;
  }
  return out;
};

/** Hide on devices: checkboxes for desktop, tablet and phone. */
function HideField({ node, patch }: { node: Block; patch: (p: Patch) => void }) {
  const t = useT('sites');
  const h = node.hide ?? {};
  return (
    <Field label={t('Hide on')}>
      <div className="checks">
        {DEVICES.map(([k, l]) => (
          <Check key={k} checked={!!h[k]} onChange={(v) => patch({ hide: clean({ ...h, [k]: v || undefined }) })} label={t(l)} />
        ))}
      </div>
    </Field>
  );
}

/** Font size per device in percent of the normal size. */
function FsField({ node, patch }: { node: Block; patch: (p: Patch) => void }) {
  const t = useT('sites');
  const f = node.fs ?? {};
  return (
    <Field label={t('Font size in % (100 = normal)')}>
      <div className="grid3">
        {DEVICES.map(([k, l]) => (
          <label key={k} className="mini">
            <span>{t(l)}</span>
            <Num value={f[k]} min={50} max={220} placeholder="100" label={t('Font size {device}', { device: t(l) })} onChange={(v) => patch({ fs: clean({ ...f, [k]: v }) })} />
          </label>
        ))}
      </div>
    </Field>
  );
}

function BorderField({ node, patch }: { node: Block; patch: (p: Patch) => void }) {
  const t = useT('sites');
  const b = node.border ?? {};
  const set = (k: string, v: any) => {
    const next = { w: b.w ?? 0, style: b.style ?? 'solid', color: b.color ?? 'token:line', ...b, [k]: v };
    patch({ border: next.w ? next : undefined });
  };
  return (
    <Field label={t('Border')}>
      <div className="grid3">
        <label className="mini">
          <span>{t('Width px')}</span>
          <Num value={b.w} min={0} max={12} placeholder="0" label={t('Border width')} onChange={(v) => set('w', v ?? 0)} />
        </label>
        <label className="mini">
          <span>{t('Line')}</span>
          <Select value={b.style ?? 'solid'} onChange={(v) => set('style', v)} options={[['solid', t('Solid')], ['dashed', t('Dashed')], ['dotted', t('Dotted')]]} />
        </label>
        <label className="mini">
          <span>{t('Colour')}</span>
          <ColorField value={b.color ?? 'token:line'} onChange={(v) => set('color', v || 'token:line')} none={t('Line')} />
        </label>
      </div>
    </Field>
  );
}

function ContrastHint({ fg, bg }: { fg?: string; bg?: string }) {
  const t = useT('sites');
  const { colors } = useSite();
  const f = resolveColor(fg, colors);
  const b = resolveColor(bg, colors) || colors.bg;
  if (!f || !b) return null;
  const r = contrast(f, b);
  if (r >= 4.5) return null;
  return (
    <p className="warn small" role="status">
      {t('Contrast {ratio}:1 – readable text needs at least 4.5:1 (BFSG/WCAG). Pick a lighter or darker colour.', { ratio: r.toFixed(1) })}
    </p>
  );
}

function ItemsEditor({ spec, node, set }: { spec: BlockSpec; node: Block; set: (p: Patch) => void }) {
  const t = useT('sites');
  const it = spec.items!;
  const label = t(it.label);
  const list: Block[] = node[it.key] ?? [];
  const upd = (next: Block[]) => set({ [it.key]: next });
  const mv = (i: number, d: number) => {
    const a = [...list];
    [a[i], a[i + d]] = [a[i + d], a[i]];
    upd(a);
  };
  return (
    <>
      {list.map((x, i) => (
        <div key={i} className="card item">
          <div className="itemhead">
            <b className="small">
              {label} {i + 1}
            </b>
            <span>
              <button className="icon-btn" disabled={!i} onClick={() => mv(i, -1)} aria-label={t('Move {item} {n} up', { item: label, n: i + 1 })}>
                ↑
              </button>
              <button className="icon-btn" disabled={i === list.length - 1} onClick={() => mv(i, 1)} aria-label={t('Move {item} {n} down', { item: label, n: i + 1 })}>
                ↓
              </button>
              <button className="icon-btn" onClick={() => upd(list.filter((_, j) => j !== i))} aria-label={t('Remove {item} {n}', { item: label, n: i + 1 })}>
                ✕
              </button>
            </span>
          </div>
          {it.fields.map((f) => (
            <Field key={f[0]} label={t(f[2])}>
              <FieldInput f={f} value={x[f[0]]} set={(p) => upd(list.map((y, j) => (j === i ? { ...y, ...p } : y)))} />
            </Field>
          ))}
        </div>
      ))}
      <button className="btn small secondary" onClick={() => upd([...list, {}])}>
        + {label}
      </button>
    </>
  );
}

export interface InspectorProps {
  node: Block;
  /** The row a column belongs to (for the column widths). */
  row?: Block;
  patch(p: Patch): void;
  /** Replaces the columns of a row (count and widths). */
  setCols(rowId: string, spans: number[]): void;
  onSaveComponent(): void;
  onDetach(): void;
  onEditComponent(): void;
}

export function Inspector(p: InspectorProps) {
  const t = useT('sites');
  const [tab, setTab] = useState('content');
  const { node } = p;
  const kind = kindOf(node);
  const spec = kind === 'block' ? BLOCKS[node.type] : undefined;
  const site = useSite();
  const set = p.patch;
  const setR = (bp: 'tablet' | 'phone', key: string, v: number | undefined) => set({ r: clean({ ...(node.r ?? {}), [bp]: { ...(node.r?.[bp] ?? {}), [key]: v } }) });
  const title = kind === 'block' ? (spec ? t(spec.label) : undefined) : kind === 'section' ? t('Section') : kind === 'row' ? t('Row') : t('Column');

  const content: ReactNode = (() => {
    if (kind === 'section')
      return (
        <>
          <Field label={t('Name (only for you, in the structure)')}>
            <Input value={node.name} onChange={(v) => set({ name: v })} placeholder={t('e.g. Hero, Contact …')} />
          </Field>
          <div className="grid2">
            <Field label={t('Content width')}>
              <Select value={node.width ?? 'normal'} onChange={(v) => set({ width: v })} options={[['narrow', t('Narrow (760 px)')], ['normal', t('Normal (1100 px)')], ['wide', t('Wide (1320 px)')], ['full', t('Full width')]]} />
            </Field>
            <Field label={t('Alignment')}>
              <Select value={node.align ?? ''} onChange={(v) => set({ align: v || undefined })} options={[['', t('As in design')], ['left', t('Left')], ['center', t('Centre')], ['right', t('Right')]]} />
            </Field>
          </div>
          <Field label={t('Anchor (for links like #contact)')}>
            <Input value={node.anchor} onChange={(v) => set({ anchor: v })} placeholder={t('contact')} />
          </Field>
        </>
      );
    if (kind === 'row') {
      const cols: Block[] = node.cols ?? [];
      const total = cols.reduce((s, c) => s + (Number(c.span) || 0), 0);
      return (
        <>
          <Field label={t('Columns')}>
            <div className="presets">
              {SECTION_PRESETS.map((pr) => (
                <button key={pr.key} className={`btn small ${cols.length === pr.spans.length && cols.every((c, i) => c.span === pr.spans[i]) ? '' : 'secondary'}`} onClick={() => p.setCols(node.id, pr.spans)}>
                  {t(pr.label)}
                </button>
              ))}
            </div>
          </Field>
          <Field label={t('Width per column (of 12)')} hint={total === 12 ? undefined : total < 12 ? t('Together {n} of 12 – the row is not quite full.', { n: total }) : t('Together {n} of 12 – the row is too wide and wraps.', { n: total })}>
            <div className="spans">
              {cols.map((c, i) => (
                <Num key={c.id} value={c.span} min={1} max={12} label={t('Width of column {n}', { n: i + 1 })} onChange={(v) => p.setCols(node.id, cols.map((x, j) => (j === i ? Math.min(12, Math.max(1, v ?? 1)) : Number(x.span) || 1)))} />
              ))}
              <button className="btn small ghost" onClick={() => p.setCols(node.id, evenCols(cols.map((c) => ({ ...c, span: 0 }))).map((c) => c.span))}>
                {t('Equal widths')}
              </button>
            </div>
          </Field>
        </>
      );
    }
    if (kind === 'col')
      return (
        <div className="grid3">
          <Field label={t('Width (of 12)')}>
            <Num value={node.span} min={1} max={12} label={t('Width')} onChange={(v) => set({ span: v ?? 6 })} />
          </Field>
          <Field label={t('Alignment')}>
            <Select value={node.align ?? ''} onChange={(v) => set({ align: v || undefined })} options={[['', t('As in section')], ['left', t('Left')], ['center', t('Centre')], ['right', t('Right')]]} />
          </Field>
          <Field label={t('Vertical')}>
            <Select value={node.valign ?? ''} onChange={(v) => set({ valign: v || undefined })} options={[['', t('Top')], ['center', t('Centre')], ['bottom', t('Bottom')]]} />
          </Field>
        </div>
      );
    if (!spec) return <p className="muted">{t('Unknown block type “{type}” – it stays unchanged.', { type: node.type })}</p>;
    return (
      <>
        {spec.hint && <p className="muted small">{t(spec.hint)}</p>}
        {node.type === 'component' && node.component_id && (
          <div className="row">
            <button className="btn small secondary" onClick={p.onEditComponent}>
              {t('Edit component')}
            </button>
            <button className="btn small ghost" onClick={p.onDetach}>
              {t('Detach from component')}
            </button>
          </div>
        )}
        {spec.fields.map((f) => (
          <Field key={f[0]} label={t(f[2])}>
            <FieldInput f={f} value={node[f[0]]} set={set} />
          </Field>
        ))}
        {node.type === 'product' && node.product_id && site.products.length > 0 && !site.products.some((x) => x.id === node.product_id) && <p className="warn small">{t('This product does not exist in this project (any more).')}</p>}
        {spec.items && <ItemsEditor spec={spec} node={node} set={set} />}
      </>
    );
  })();

  const style: ReactNode = (() => {
    if (kind === 'section')
      return (
        <>
          <div className="grid2">
            <Field label={t('Background')}>
              <ColorField value={node.bg} onChange={(v) => set({ bg: v })} none={t('Transparent')} />
            </Field>
            <Field label={t('Text colour (empty = automatically readable)')}>
              <ColorField value={node.color} onChange={(v) => set({ color: v })} none={t('Automatic')} />
            </Field>
          </div>
          <ContrastHint fg={node.color} bg={node.bg} />
          <Field label={t('Background image')}>
            <ImageField value={node.bg_image ?? ''} onChange={(url) => set({ bg_image: url || undefined })} />
          </Field>
          {node.bg_image && (
            <Field label={t('Darken: {n}%', { n: node.bg_overlay ?? 0 })}>
              <input type="range" min={0} max={90} step={5} value={node.bg_overlay ?? 0} onChange={(e) => set({ bg_overlay: Number(e.target.value) })} />
            </Field>
          )}
          <div className="grid3">
            <Field label={t('Spacing top/bottom (px)')}>
              <Num value={node.pad_y} min={0} max={240} label={t('Spacing top and bottom')} onChange={(v) => set({ pad_y: v ?? 0 })} />
            </Field>
            <Field label={t('Spacing left/right (px)')}>
              <Num value={node.pad_x} min={0} max={120} label={t('Spacing left and right')} onChange={(v) => set({ pad_x: v ?? 0 })} />
            </Field>
            <Field label={t('Corners (px)')}>
              <Num value={node.radius} min={0} max={64} label={t('Corner radius')} onChange={(v) => set({ radius: v })} />
            </Field>
          </div>
          <BorderField node={node} patch={set} />
        </>
      );
    if (kind === 'row')
      return (
        <>
          <div className="grid3">
            <Field label={t('Space between columns (px)')}>
              <Num value={node.gap} min={0} max={80} label={t('Column gap')} onChange={(v) => set({ gap: v ?? 0 })} />
            </Field>
            <Field label={t('Vertical')}>
              <Select value={node.valign ?? ''} onChange={(v) => set({ valign: v || undefined })} options={[['', t('Top')], ['center', t('Centre')], ['bottom', t('Bottom')], ['stretch', t('Equal height')]]} />
            </Field>
          </div>
          <Check checked={!!node.rev} onChange={(v) => set({ rev: v || undefined })} label={t('Reverse the column order (right one first on phones)')} />
        </>
      );
    if (kind === 'col')
      return (
        <>
          <div className="grid2">
            <Field label={t('Background')}>
              <ColorField value={node.bg} onChange={(v) => set({ bg: v })} none={t('Transparent')} />
            </Field>
            <Field label={t('Padding (px)')}>
              <Num value={node.pad} min={0} max={80} label={t('Padding')} onChange={(v) => set({ pad: v })} />
            </Field>
            <Field label={t('Corners (px)')}>
              <Num value={node.radius} min={0} max={64} label={t('Corner radius')} onChange={(v) => set({ radius: v })} />
            </Field>
            <Field label={t('Shadow')}>
              <Select value={node.shadow ?? ''} onChange={(v) => set({ shadow: v || undefined })} options={[['', t('None')], ['sm', t('Subtle')], ['md', t('Medium')], ['lg', t('Strong')]]} />
            </Field>
          </div>
          <BorderField node={node} patch={set} />
          <Check checked={!!node.sticky} onChange={(v) => set({ sticky: v || undefined })} label={t('Stick while scrolling (desktop only)')} />
        </>
      );
    if (spec?.plain) return <p className="muted small">{t('This block has no colour or spacing options.')}</p>;
    return (
      <>
        <div className="grid2">
          <Field label={t('Background')}>
            <ColorField value={node.bg} onChange={(v) => set({ bg: v })} none={t('Transparent')} />
          </Field>
          <Field label={t('Text colour')}>
            <ColorField value={node.color} onChange={(v) => set({ color: v })} none={t('Automatic')} />
          </Field>
        </div>
        <ContrastHint fg={node.color} bg={node.bg} />
        <div className="grid3">
          <Field label={t('Alignment')}>
            <Select value={node.align ?? ''} onChange={(v) => set({ align: v || undefined })} options={[['', t('Default')], ['left', t('Left')], ['center', t('Centre')], ['right', t('Right')]]} />
          </Field>
          <Field label={t('Padding (px)')}>
            <Num value={node.padding} min={0} max={240} placeholder="48" label={t('Padding')} onChange={(v) => set({ padding: v })} />
          </Field>
          <Field label={t('Shadow')}>
            <Select value={node.shadow ?? ''} onChange={(v) => set({ shadow: v || undefined })} options={[['', t('None')], ['sm', t('Subtle')], ['md', t('Medium')], ['lg', t('Strong')]]} />
          </Field>
        </div>
      </>
    );
  })();

  const responsive: ReactNode = (
    <>
      <HideField node={node} patch={set} />
      {kind === 'row' && (
        <Field label={t('Stack columns from')} hint={t('Below that, the columns stack on top of each other.')}>
          <Select value={node.stack ?? 'phone'} onChange={(v) => set({ stack: v })} options={[['phone', t('Phone (up to 640 px)')], ['tablet', t('Tablet (up to 1024 px)')], ['never', t('Never – always side by side')]]} />
        </Field>
      )}
      {kind === 'col' && (
        <Field label={t('Width on smaller devices (of 12, empty = as on desktop)')}>
          <div className="grid2">
            <label className="mini">
              <span>{t('Tablet')}</span>
              <Num value={node.r?.tablet?.span} min={1} max={12} label={t('Width on tablet')} onChange={(v) => setR('tablet', 'span', v)} />
            </label>
            <label className="mini">
              <span>{t('Phone')}</span>
              <Num value={node.r?.phone?.span} min={1} max={12} label={t('Width on phone')} onChange={(v) => setR('phone', 'span', v)} />
            </label>
          </div>
        </Field>
      )}
      {kind === 'section' && (
        <Field label={t('Spacing top/bottom on smaller devices (px)')}>
          <div className="grid2">
            <label className="mini">
              <span>{t('Tablet')}</span>
              <Num value={node.r?.tablet?.pad_y} min={0} max={240} label={t('Spacing on tablet')} onChange={(v) => setR('tablet', 'pad_y', v)} />
            </label>
            <label className="mini">
              <span>{t('Phone')}</span>
              <Num value={node.r?.phone?.pad_y} min={0} max={240} label={t('Spacing on phone')} onChange={(v) => setR('phone', 'pad_y', v)} />
            </label>
          </div>
        </Field>
      )}
      {kind !== 'row' && <FsField node={node} patch={set} />}
      {kind === 'block' && !spec?.plain && (
        <Field label={t('Anchor (for links like #pricing)')}>
          <Input value={node.anchor} onChange={(v) => set({ anchor: v })} placeholder={t('pricing')} />
        </Field>
      )}
    </>
  );

  return (
    <div className="inspector card" data-tour="site-inspector">
      <div className="insp-head">
        <h3>{title}</h3>
        {(kind === 'section' || kind === 'block') && node.type !== 'component' && (
          <button className="btn small ghost" onClick={p.onSaveComponent} data-tour="site-save-component">
            {t('Save as component')}
          </button>
        )}
      </div>
      <Tabs tabs={[['content', t('Content')], ...(kind === 'block' && spec?.plain && node.type !== 'spacer' ? [] : [['style', t('Style')] as [string, string]]), ['responsive', t('Devices')]]} value={tab} onChange={setTab} />
      <div className="insp-body">{tab === 'content' ? content : tab === 'style' ? style : responsive}</div>
    </div>
  );
}

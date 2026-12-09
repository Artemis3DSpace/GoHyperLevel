import { useState } from 'react';
import { api, dt } from '../api';
import { useT } from '../i18n';
import { MoreFields } from '../areas/fields';
import { Badge, Check, Field, Input, Select, Spinner, act, confirmAsk, useLoad } from '../ui';

/**
 * Website → "SEO & access" (docs/sites.md#seo-check): the SEO check of every page, structured data (schema.org) per page, password
 * protection for a page or the whole site, and the hint on URL parameters as text. Server: modules/site-seo.ts, site-protect.ts,
 * site-dyntext.ts.
 */

const tone = (level: string) => (level === 'error' ? 'red' : level === 'warning' ? 'yellow' : 'gray');

export function SiteSeoTab({ funnel }: { funnel: any }) {
  return (
    <>
      <SeoCheck funnel={funnel} />
      <SchemaCard funnel={funnel} />
      <LocksCard funnel={funnel} />
      <PagesCard funnel={funnel} />
      <DynTextCard />
      <ExternalAudit />
    </>
  );
}

/** Any website on the web (a prospect's, the old site before a relaunch): POST /api/seo-audit. */
function ExternalAudit() {
  const t = useT('gaps');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState<any>(null);
  const levelText: Record<string, string> = { error: t('Error'), warning: t('Warning'), info: t('Note') };
  const run = async () => {
    setBusy(true);
    const res = await act(() => api.post('/api/seo-audit', { url }));
    setBusy(false);
    if (res) setR(res);
  };
  return (
    <div className="card" data-tour="seo-audit-url">
      <h2 style={{ marginTop: 0 }}>{t('Check any website')}</h2>
      <MoreFields id="seo-audit-url" values={[url]} label={t('Check a prospect’s website or your old site')}>
        <div className="row" style={{ gap: 6 }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <Input value={url} onChange={setUrl} placeholder="https://example.de" aria-label={t('Website address')} />
          </div>
          <button className="btn small" disabled={!url.trim() || busy} onClick={run}>
            {busy ? t('Checking …') : t('Check')}
          </button>
        </div>
        {r && (
          <>
            <p>
              <strong style={{ fontSize: 24 }}>{r.score}</strong> / 100 <span className="muted small">· {r.url}</span>
            </p>
            <ul className="small" style={{ paddingLeft: 18 }}>
              {r.issues.map((i: any) => (
                <li key={i.rule}>
                  <Badge tone={tone(i.level)}>{levelText[i.level]}</Badge> {i.message} <span className="muted">{i.hint}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </MoreFields>
    </div>
  );
}

function SeoCheck({ funnel }: { funnel: any }) {
  const t = useT('gaps');
  const [report, setReport] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState('');
  const levelText: Record<string, string> = { error: t('Error'), warning: t('Warning'), info: t('Note') };
  const run = async () => {
    setBusy(true);
    const r = await act(() => api.get(`/api/funnels/${funnel.id}/seo`));
    setBusy(false);
    if (r) setReport(r);
  };
  return (
    <div className="card" data-tour="site-seo">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>{t('SEO check')}</h2>
        <button className="btn small" disabled={busy} onClick={run}>
          {busy ? t('Checking …') : report ? t('Check again') : t('Check pages')}
        </button>
      </div>
      <p className="muted small">{t('Checks title, description, headings, alt texts, amount of text, links and structured data of every page.')}</p>
      {report && (
        <>
          <p>
            <strong style={{ fontSize: 28 }}>{report.score}</strong> / 100 <span className="muted small">· {dt(report.checked_at)}</span>
          </p>
          {report.site.map((i: any) => (
            <p key={i.rule + i.message} className="small">
              <Badge tone={tone(i.level)}>{levelText[i.level]}</Badge> {i.message} <span className="muted">{i.hint}</span>
            </p>
          ))}
          <table className="t">
            <thead>
              <tr>
                <th>{t('Page')}</th>
                <th>{t('Points')}</th>
                <th>{t('Findings')}</th>
              </tr>
            </thead>
            <tbody>
              {report.pages.map((p: any) => (
                <tr key={p.id}>
                  <td>
                    <a href={p.url} target="_blank" rel="noreferrer">
                      {p.name}
                    </a>
                  </td>
                  <td>
                    <Badge tone={p.score >= 85 ? 'green' : p.score >= 60 ? 'yellow' : 'red'}>{p.score}</Badge>
                  </td>
                  <td>
                    {p.issues.length === 0 ? (
                      <span className="muted small">{t('All good')}</span>
                    ) : (
                      <>
                        <button className="btn small secondary" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? '' : p.id)}>
                          {t.plural(p.issues.length, { one: '{n} Befund', other: '{n} findings' })}
                        </button>
                        {open === p.id && (
                          <ul className="small" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                            {p.issues.map((i: any) => (
                              <li key={i.rule}>
                                <Badge tone={tone(i.level)}>{levelText[i.level]}</Badge> {i.message} <span className="muted">{i.hint}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

function SchemaCard({ funnel }: { funnel: any }) {
  const t = useT('gaps');
  const [pageId, setPageId] = useState<string>(funnel.pages[0]?.id ?? '');
  const data = useLoad(() => (pageId ? api.get(`/api/funnel-pages/${pageId}/schema`) : Promise.resolve(null)), [pageId]);
  const [draft, setDraft] = useState<{ page: string; type: string; data: Record<string, string> } | null>(null);
  const d = data.data;
  if (!funnel.pages.length) return null;
  const cur = draft?.page === pageId ? draft : d ? { page: pageId, type: d.type || d.suggestion?.type || '', data: d.saved ? d.data : (d.suggestion?.data ?? {}) } : null;
  const spec = cur && d ? d.types[cur.type] : null;
  const req = spec ? spec.fields.filter((f: any) => f.required) : [];
  const more = spec ? spec.fields.filter((f: any) => !f.required) : [];
  const setField = (k: string, v: string) => cur && setDraft({ ...cur, data: { ...cur.data, [k]: v } });
  const save = async (remove = false) => {
    if (!cur) return;
    const r = await act(() => api.put(`/api/funnel-pages/${pageId}/schema`, remove ? { type: '' } : { type: cur.type, data: cur.data }), remove ? t('Removed') : t('Saved'));
    if (r) {
      setDraft(null);
      data.reload();
    }
  };
  const field = (f: any) => (
    <Field key={f.key} label={t(f.label)}>
      <Input value={cur?.data[f.key] ?? ''} onChange={(v) => setField(f.key, v)} />
    </Field>
  );
  return (
    <div className="card" data-tour="site-schema">
      <h2 style={{ marginTop: 0 }}>{t('Structured data (Schema.org)')}</h2>
      <p className="muted small">{t('Lets Google show stars, FAQs, opening hours or prices right in the search results.')}</p>
      <div className="grid2">
        <Field label={t('Page')}>
          <Select value={pageId} onChange={(v) => (setPageId(v), setDraft(null))} options={funnel.pages.map((p: any) => [p.id, p.name] as [string, string])} />
        </Field>
        {d && cur && (
          <Field label={t('Type')}>
            <Select value={cur.type} onChange={(v) => setDraft({ page: pageId, type: v, data: cur.data })} options={[['', t('– none –')], ...Object.entries(d.types).map(([k, v]: [string, any]) => [k, t(v.label)] as [string, string])]} />
          </Field>
        )}
      </div>
      {!d && <Spinner />}
      {d && cur && spec && (
        <>
          {cur.type === 'FAQPage' && <p className="small muted">{d.faq ? t('{n} questions from the page’s FAQ blocks.', { n: d.faq }) : t('The page has no FAQ block yet.')}</p>}
          <div className="grid2">{req.map(field)}</div>
          {more.length > 0 && (
            <MoreFields id="site-schema-fields" values={more.map((f: any) => cur.data[f.key])}>
              <div className="grid2">{more.map(field)}</div>
            </MoreFields>
          )}
        </>
      )}
      {d && cur && (
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn small" disabled={!cur.type} onClick={() => save()}>
            {t('Save')}
          </button>
          {d.saved && (
            <button className="btn small secondary" onClick={() => save(true)}>
              {t('Remove')}
            </button>
          )}
          {d.saved && <Badge tone="green">{t('live on the page')}</Badge>}
        </div>
      )}
      {d?.json && (
        <details style={{ marginTop: 8 }}>
          <summary className="small">{t('View JSON-LD')}</summary>
          <pre className="small" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {JSON.stringify(d.json, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}

function LocksCard({ funnel }: { funnel: any }) {
  const t = useT('gaps');
  const locks = useLoad(() => api.get<any[]>(`/api/funnels/${funnel.id}/locks`), [funnel.id]);
  const [form, setForm] = useState({ page_id: '', password: '', hint: '' });
  const nameOf = (pid: string | null) => (pid ? (funnel.pages.find((p: any) => p.id === pid)?.name ?? '?') : t('Whole website'));
  const save = async () => {
    const r = await act(() => api.put(`/api/funnels/${funnel.id}/locks`, { page_id: form.page_id || null, password: form.password, hint: form.hint }), t('Password set'));
    if (r) {
      setForm({ page_id: '', password: '', hint: '' });
      locks.reload();
    }
  };
  return (
    <div className="card" data-tour="site-locks">
      <h2 style={{ marginTop: 0 }}>{t('Password protection')}</h2>
      <p className="muted small">{t('Visitors see a password field instead of the page. A new password ends all open access.')}</p>
      {(locks.data ?? []).length > 0 && (
        <table className="t">
          <tbody>
            {locks.data!.map((l: any) => (
              <tr key={l.id}>
                <td>
                  🔒 {nameOf(l.page_id)}
                  {l.hint && <div className="muted small">{l.hint}</div>}
                </td>
                <td className="muted small">{dt(l.updated_at)}</td>
                <td style={{ textAlign: 'right' }}>
                  <button className="btn small secondary" onClick={async () => confirmAsk(t('Remove the password protection of “{n}”?', { n: nameOf(l.page_id) })) && (await act(() => api.del(`/api/funnels/${funnel.id}/locks/${l.id}`))) && locks.reload()}>
                    {t('Remove')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="grid2">
        <Field label={t('Protect')}>
          <Select value={form.page_id} onChange={(v) => setForm({ ...form, page_id: v })} options={[['', t('Whole website')], ...funnel.pages.map((p: any) => [p.id, p.name] as [string, string])]} />
        </Field>
        <Field label={t('Password')}>
          <Input type="text" autoComplete="new-password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} placeholder={t('at least 4 characters')} />
        </Field>
      </div>
      <MoreFields id="site-lock-more" values={[form.hint]}>
        <Field label={t('Hint for visitors')}>
          <Input value={form.hint} onChange={(v) => setForm({ ...form, hint: v })} placeholder={t('e.g. The password is in your invitation.')} />
        </Field>
      </MoreFields>
      <button className="btn small" disabled={form.password.length < 4} onClick={save}>
        {t('Set password')}
      </button>
    </div>
  );
}

/** Order of the pages (the first is the start page) and taking single pages offline (modules/site-pages.ts). */
function PagesCard({ funnel }: { funnel: any }) {
  const t = useT('gaps');
  const pages = useLoad(() => api.get<any[]>(`/api/funnels/${funnel.id}/pages-state`), [funnel.id]);
  if (!pages.data) return null;
  const list = pages.data;
  const move = async (i: number, d: number) => {
    const ids = list.map((p) => p.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    (await act(() => api.post(`/api/funnels/${funnel.id}/reorder`, { page_ids: ids }))) && pages.reload();
  };
  return (
    <div className="card" data-tour="site-pages">
      <h2 style={{ marginTop: 0 }}>{t('Pages: order & online')}</h2>
      <p className="muted small">{t('The first page is the start page. A page taken offline shows visitors the 404 page – everything else stays online.')}</p>
      <table className="t">
        <tbody>
          {list.map((p, i) => (
            <tr key={p.id}>
              <td>
                {p.name} <span className="muted small">/{p.slug}</span> {p.start && <Badge tone="blue">{t('Start page')}</Badge>} {p.offline && <Badge tone="red">{t('offline')}</Badge>}
              </td>
              <td style={{ textAlign: 'right' }}>
                <div className="actions" style={{ justifyContent: 'flex-end' }}>
                  <button className="btn small secondary" disabled={i === 0} aria-label={t('Move {n} up', { n: p.name })} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button className="btn small secondary" disabled={i === list.length - 1} aria-label={t('Move {n} down', { n: p.name })} onClick={() => move(i, 1)}>
                    ↓
                  </button>
                  <button className="btn small secondary" onClick={async () => (await act(() => api.put(`/api/funnel-pages/${p.id}/offline`, { offline: !p.offline }))) && pages.reload()}>
                    {p.offline ? t('Put online') : t('Take offline')}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DynTextCard() {
  const t = useT('gaps');
  return (
    <div className="card" data-tour="site-dyntext">
      <h2 style={{ marginTop: 0 }}>{t('Text from the link (URL parameters)')}</h2>
      <p className="small">
        {t('Write in any text')} <code>{'{{url.name|Freund}}'}</code> – {t('whoever opens …/page?name=Anna reads “Anna”, everyone else “Freund”.')}
      </p>
      <p className="small muted">
        {t('Show text depending on the link:')} <code>{'{{#if url.quelle == "facebook"}}…{{else}}…{{/if}}'}</code>
      </p>
    </div>
  );
}

/** Website → Design: upload own font files and use them for body text and headings (modules/site-fonts.ts). */
export function SiteFonts({ funnelId }: { funnelId: string }) {
  const t = useT('gaps');
  const fonts = useLoad(() => api.get<any>('/api/site-fonts'), []);
  const use = useLoad(() => api.get<any>(`/api/site-fonts/use/${funnelId}`), [funnelId]);
  const [up, setUp] = useState({ family: '', weight: '400', style: 'normal' });
  const [busy, setBusy] = useState(false);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return void act(() => Promise.reject(new Error(t('Font file larger than 3 MB'))));
    setBusy(true);
    const data = await new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => rej(r.error);
      r.readAsDataURL(file);
    });
    const family = up.family.trim() || file.name.replace(/\.[^.]+$/, '').replace(/[-_](regular|bold|italic|\d+)$/i, '');
    const ok = await act(() => api.post('/api/site-fonts', { family, weight: Number(up.weight), style: up.style, data }), t('Font uploaded'));
    setBusy(false);
    if (ok) {
      fonts.reload();
      use.reload();
    }
  };
  const choose = async (patch: Record<string, string>) => (await act(() => api.put(`/api/site-fonts/use/${funnelId}`, { body: use.data?.body ?? '', heading: use.data?.heading ?? '', ...patch }), t('Saved'))) && use.reload();
  const families: string[] = use.data?.families ?? [];
  const opts: [string, string][] = [['', t('Font from the design')], ...families.map((f) => [f, f] as [string, string])];
  return (
    <div className="card" data-tour="site-fonts">
      <h2 style={{ marginTop: 0 }}>{t('Own fonts')}</h2>
      <p className="muted small">{t('Upload WOFF2, WOFF, TTF or OTF – the files stay on your server, no Google Fonts.')}</p>
      {families.length > 0 && (
        <div className="grid2">
          <Field label={t('Body text')}>
            <Select value={use.data?.body ?? ''} onChange={(v) => choose({ body: v })} options={opts} />
          </Field>
          <Field label={t('Headings')}>
            <Select value={use.data?.heading ?? ''} onChange={(v) => choose({ heading: v })} options={opts} />
          </Field>
        </div>
      )}
      <div className="grid2">
        <Field label={t('Font name')}>
          <Input value={up.family} onChange={(v) => setUp({ ...up, family: v })} placeholder={t('e.g. Brand font')} />
        </Field>
        <Field label={t('File')}>
          <input type="file" accept=".woff2,.woff,.ttf,.otf" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
        </Field>
      </div>
      <MoreFields id="site-font-more" values={[up.weight !== '400' ? up.weight : '', up.style !== 'normal' ? up.style : '']}>
        <div className="grid2">
          <Field label={t('Weight')}>
            <Select value={up.weight} onChange={(v) => setUp({ ...up, weight: v })} options={['100', '200', '300', '400', '500', '600', '700', '800', '900']} />
          </Field>
          <Field label={t('Style')}>
            <Check checked={up.style === 'italic'} onChange={(v) => setUp({ ...up, style: v ? 'italic' : 'normal' })} label={t('Italic')} />
          </Field>
        </div>
      </MoreFields>
      {(fonts.data?.fonts ?? []).length > 0 && (
        <table className="t">
          <tbody>
            {fonts.data.fonts.map((f: any) => (
              <tr key={f.id}>
                <td>
                  {f.family} <span className="muted small">{f.weight}{f.style === 'italic' ? ` ${t('italic')}` : ''} · {f.format.toUpperCase()}</span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button className="btn small secondary" onClick={async () => confirmAsk(t('Delete the font “{n}”?', { n: f.family })) && (await act(() => api.del(`/api/site-fonts/${f.id}`))) && (fonts.reload(), use.reload())}>
                    {t('Delete')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

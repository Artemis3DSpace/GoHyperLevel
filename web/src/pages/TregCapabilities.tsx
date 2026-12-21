import { useState } from 'react';
import { api } from '../api';
import { Badge, Empty, Field, Select, Spinner, Textarea, act, toastError, useLoad } from '../ui';

/**
 * Reusable Treg **data** capability panel (Assignment 6).
 *
 * One component for the six priority areas — B2B prospecting, email discovery & verification,
 * company intelligence, SEO/AEO, website research, social and advertising intelligence. It reads
 * the capability registry (`/api/treg/capabilities`) and runs one routed capability
 * (`POST /api/treg/call`). Provider selection, fallback and the per-call cost cap stay in Treg;
 * paid execution is off until `ALLOW_PAID_PROVIDER_CALLS` is enabled.
 *
 * Data only — Treg AI image/video/voice/music generation stays on the existing BYOK providers and
 * is not offered here.
 */

type Cap = { endpoint: string; area: string; label: string; hint: string; inputs: string };
type Area = { key: string; label: string };

export function TregCapabilityPanel({ area, compact = false }: { area?: string; compact?: boolean }) {
  const caps = useLoad<any>(() => api.get('/api/treg/capabilities'), []);
  const [endpoint, setEndpoint] = useState('');
  const [params, setParams] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);

  if (caps.loading) return <Spinner />;
  if (caps.error) return <Empty>{caps.error}</Empty>;

  const areas: Area[] = Array.isArray(caps.data?.areas) ? caps.data.areas : [];
  const areaLabel = (k: string) => areas.find((a) => a.key === k)?.label ?? k;
  const list: Cap[] = (Array.isArray(caps.data?.capabilities) ? caps.data.capabilities : []).filter((c: Cap) => !area || c.area === area);
  const enabled = !!caps.data?.execution?.enabled;
  const current = list.find((c) => c.endpoint === endpoint);

  const run = async () => {
    if (!endpoint) return toastError('Pick a capability first');
    let parsed: Record<string, unknown> = {};
    if (params.trim()) {
      try {
        parsed = JSON.parse(params);
      } catch {
        return toastError('Inputs must be valid JSON, e.g. {"domain":"acme.com"}');
      }
    }
    setBusy(true);
    setResult(null);
    const r = await act(() => api.post('/api/treg/call', { endpoint, params: parsed }));
    setBusy(false);
    if (r) setResult(r);
  };

  const rows = result?.data?.results ?? result?.data?.items ?? (Array.isArray(result?.data) ? result.data : null);
  const count = Array.isArray(rows) ? rows.length : result?.data ? 1 : 0;

  return (
    <section className="card" style={{ padding: 16, marginBottom: 16 }} data-tour="treg-capabilities">
      <div className="row" style={{ alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <strong>Treg data capabilities</strong>
        <Badge tone={enabled ? 'green' : 'gray'}>{enabled ? 'execution on' : 'execution off'}</Badge>
        <span className="muted small">{list.length} capabilities{area ? ` · ${areaLabel(area)}` : ` · ${areas.length} areas`}</span>
      </div>
      {!compact && (
        <p className="muted small" style={{ marginTop: 0 }}>
          B2B prospecting, email discovery &amp; verification, company intelligence, SEO/AEO, website research, social and
          advertising intelligence — one connector, provider fallback and cost cap handled by Treg. Paid execution is off until
          approved. AI image/video/voice generation stays on your existing providers.
        </p>
      )}
      <Field label="Capability" hint={current ? current.hint : 'Choose the job to run.'}>
        <Select
          value={endpoint}
          onChange={setEndpoint}
          placeholder="Select a capability…"
          options={list.map((c) => [c.endpoint, `${areaLabel(c.area)} · ${c.label}`] as [string, string])}
        />
      </Field>
      {current && <p className="muted small" style={{ marginTop: -4 }}>{current.endpoint} · inputs: {current.inputs}</p>}
      <Field label="Inputs (JSON)" hint="Key/value inputs for the capability, e.g. { &quot;domain&quot;: &quot;acme.com&quot; }.">
        <Textarea value={params} onChange={setParams} rows={2} placeholder='{ "domain": "acme.com" }' />
      </Field>
      <p className="row" style={{ gap: 8, alignItems: 'center' }}>
        <button className="btn" disabled={!enabled || busy || !endpoint} onClick={run}>
          {busy ? 'Running…' : 'Run capability'}
        </button>
        {!enabled && <span className="muted small">Provider execution is disabled (set ALLOW_PAID_PROVIDER_CALLS=true after approving spend).</span>}
      </p>
      {result && (
        <div style={{ marginTop: 8 }}>
          <div className="row" style={{ gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Badge tone="blue">{count} row(s)</Badge>
            {result.attribution?.provider && <span className="muted small">provider: {result.attribution.provider}</span>}
            {result.attribution?.cost_usd !== null && result.attribution?.cost_usd !== undefined && (
              <span className="muted small">cost: ${Number(result.attribution.cost_usd).toFixed(6)}</span>
            )}
            {result.attribution?.tier && <span className="muted small">tier: {result.attribution.tier}</span>}
          </div>
          <pre style={{ maxHeight: 260, overflow: 'auto', fontSize: 12, background: 'var(--code-background, #f6f8fa)', padding: 10, borderRadius: 8 }}>
            {JSON.stringify(rows ?? result.data, null, 2).slice(0, 8000)}
          </pre>
        </div>
      )}
    </section>
  );
}

/*
 * Ported Open Mercato DealsKpiStrip + PipelineStageBar (MIT License)
 * Source: open-mercato/open-mercato/packages/core/src/modules/customers/components/DealsKpiStrip.tsx
 *         & components/kpi/PipelineStageBar.tsx
 */
import { ArrowUp, CheckCircle2 } from 'lucide-react';

export interface StageSlice {
  label: string;
  count: number;
  value: number;
  color: string;
}

export interface KpiStripProps {
  pipelineValue: number;
  currency?: string;
  activeDealsCount: number;
  pipelineCount: number;
  stages: StageSlice[];
  ownersCount: number;
  needAttentionCount: number;
  wonValue: number;
  wonCount: number;
  avgWonDeal: number;
  winRatePct: number;
  winRateDeltaPp?: number;
}

const SEG_COLORS = ['var(--om-seg-amber)', 'var(--om-seg-emerald)', 'var(--om-seg-blue)', 'var(--om-seg-orange)', 'var(--om-seg-violet)'];

export function stageColor(idx: number): string {
  return SEG_COLORS[idx % SEG_COLORS.length]!;
}

function compactMoney(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(Math.round(n));
}

export function DealsKpiStrip({
  pipelineValue,
  currency = 'GBP',
  activeDealsCount,
  pipelineCount,
  stages,
  ownersCount,
  needAttentionCount,
  wonValue,
  wonCount,
  avgWonDeal,
  winRatePct,
  winRateDeltaPp,
}: KpiStripProps) {
  const activeStages = stages.filter((s) => s.count > 0);
  const totalStageCount = activeStages.reduce((s, x) => s + x.count, 0) || 1;
  const sparkY = Math.max(4, Math.min(26, 26 - Math.round((winRatePct / 100) * 22)));

  return (
    <section className="om-kpi-strip" aria-label="Pipeline metrics">
      {/* Card 1: PIPELINE VALUE + segmented PipelineStageBar */}
      <div className="om-kpi-card">
        <div className="om-kpi-top">
          <span className="om-kpi-overline">Pipeline value</span>
          <span className="om-delta-pill">--</span>
        </div>
        <div className="om-kpi-figure">
          <span>{compactMoney(pipelineValue)}</span>
          <span className="om-kpi-unit">{currency}</span>
        </div>
        <div className="om-kpi-sub">All pipelines · this quarter</div>
        <div className="om-kpi-sub">
          <strong style={{ color: 'var(--om-fg)' }}>{activeDealsCount}</strong> active deals across{' '}
          <strong style={{ color: 'var(--om-fg)' }}>{pipelineCount}</strong> pipeline{pipelineCount === 1 ? '' : 's'}
        </div>
        {activeStages.length > 0 ? (
          <>
            <div className="om-stage-bar">
              {activeStages.slice(0, 5).map((st, idx) => (
                <div
                  key={st.label + idx}
                  className="om-stage-seg"
                  style={{ flex: st.count / totalStageCount, background: st.color }}
                  title={`${st.label}: ${st.count} (${compactMoney(st.value)} ${currency})`}
                />
              ))}
            </div>
            <div className="om-stage-legend">
              {activeStages.slice(0, 4).map((st, idx) => (
                <span key={st.label + idx} className="om-stage-legend-item">
                  <span className="om-stage-legend-dot" style={{ background: st.color }} />
                  <span>{st.label}</span>
                  <strong style={{ color: 'var(--om-fg)' }}>{st.count}</strong>
                </span>
              ))}
            </div>
          </>
        ) : null}
      </div>

      {/* Card 2: ACTIVE DEALS */}
      <div className="om-kpi-card">
        <div className="om-kpi-top">
          <span className="om-kpi-overline">Active deals</span>
          <span className="om-delta-pill">--</span>
        </div>
        <div className="om-kpi-figure">
          <span>{activeDealsCount}</span>
        </div>
        <div className="om-kpi-sub">All pipelines · this quarter</div>
        <div className="om-kpi-sub">
          {ownersCount} owner{ownersCount === 1 ? '' : 's'} · {needAttentionCount} need attention
        </div>
      </div>

      {/* Card 3: WON THIS QUARTER */}
      <div className="om-kpi-card">
        <div className="om-kpi-top">
          <span className="om-kpi-overline">Won this quarter</span>
          <span className="om-delta-pill">--</span>
        </div>
        <div className="om-kpi-figure">
          <span>{compactMoney(wonValue)}</span>
          <span className="om-kpi-unit">{currency}</span>
        </div>
        <div className="om-kpi-sub">All pipelines · this quarter</div>
        <div className="om-kpi-sub">
          <CheckCircle2 size={13} style={{ color: 'var(--om-seg-emerald)' }} />
          <span>
            <strong style={{ color: 'var(--om-fg)' }}>{wonCount}</strong> deal{wonCount === 1 ? '' : 's'} closed this quarter
          </span>
        </div>
        <div className="om-kpi-sub">avg deal {compactMoney(avgWonDeal)} {currency}</div>
      </div>

      {/* Card 4: WIN RATE + Sparkline */}
      <div className="om-kpi-card">
        <div className="om-kpi-top">
          <span className="om-kpi-overline">Win rate</span>
          {winRateDeltaPp !== undefined && winRateDeltaPp > 0 ? (
            <span className="om-delta-pill up">
              <ArrowUp size={11} />
              {winRateDeltaPp}pp
            </span>
          ) : (
            <span className="om-delta-pill">--</span>
          )}
        </div>
        <div className="om-kpi-figure">
          <span>{winRatePct}</span>
          <span className="om-kpi-unit">%</span>
        </div>
        <div className="om-kpi-sub">All pipelines · this quarter</div>
        <div className="om-kpi-sub">from 0% last quarter</div>
        <svg viewBox="0 0 140 30" style={{ width: '100%', height: 28, marginTop: 'auto' }} aria-hidden="true">
          <path
            d={`M 0 28 L 88 28 L 118 ${sparkY} L 140 ${sparkY} L 140 30 L 0 30 Z`}
            fill="var(--om-border)"
            opacity="0.55"
          />
          <path
            d={`M 0 28 L 88 28 L 118 ${sparkY} L 140 ${sparkY}`}
            fill="none"
            stroke="var(--om-fg)"
            strokeWidth="1.75"
          />
        </svg>
      </div>
    </section>
  );
}

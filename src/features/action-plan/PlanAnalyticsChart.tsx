'use client';

import { BarChart3, Table2 } from 'lucide-react';
import { useState } from 'react';
import type { DistributionCount } from '@/domain/policies/plan-metrics';
import { safeLookup } from '@/shared/utilities/safe';

const SERIES_COLORS: Record<string, string> = {
  BLOCKED_UNSAFE: '#f87171',
  CONFLICTING: '#f87171',
  IMMEDIATE_ESCALATION: '#fbbf24',
  REQUIRES_CONFIRMATION: '#fbbf24',
  PARTIALLY_VERIFIED: '#fbbf24',
  VERIFIED: '#34d399',
  SAFE_INFORMATIONAL: '#34d399',
  VERIFIED_FACT: '#34d399',
};

function resolveSeriesColor(key: string): string {
  return safeLookup(SERIES_COLORS, key) ?? '#60a5fa';
}

function SeriesSvgView(props: { readonly series: readonly DistributionCount[]; readonly maxValue: number }) {
  const barAreaWidth = 270;
  const rowStep = 28;
  const svgHeight = Math.max(120, props.series.length * rowStep + 24);

  return (
    <svg
      viewBox={`0 0 640 ${String(svgHeight)}`}
      role="img"
      aria-labelledby="plan-chart-title plan-chart-desc"
      className="analytics-svg"
    >
      <title id="plan-chart-title">CivicBridge Safety Authorization and Evidence Distribution</title>
      <desc id="plan-chart-desc">
        Horizontal bar summary displaying verified actions, safety blocks, evidence counts, and open epistemic gaps.
      </desc>
      <line x1="255" y1="8" x2="255" y2={svgHeight - 10} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      {props.series.map((item, idx) => {
        const y = 14 + idx * rowStep;
        const scaledWidth = item.count > 0 ? Math.max(8, Math.round((item.count / props.maxValue) * barAreaWidth)) : 2;
        return (
          <g key={item.key}>
            <text x="8" y={y + 13} fill="#ffffff" fontSize="12" fontWeight="600">
              {item.label}
            </text>
            <rect x="262" y={y} width={scaledWidth} height="18" rx="4" fill={resolveSeriesColor(item.key)} />
            <text x={270 + scaledWidth} y={y + 13} fill="#cbd5e1" fontSize="12" fontWeight="700">
              {item.count}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SeriesTableView(props: { readonly series: readonly DistributionCount[] }) {
  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <caption className="sr-only">Tabular breakdown of safety action authorizations and evidence counts</caption>
        <thead>
          <tr>
            <th scope="col">Metric Category</th>
            <th scope="col">Key</th>
            <th scope="col">Count</th>
          </tr>
        </thead>
        <tbody>
          {props.series.map((item) => (
            <tr key={item.key}>
              <th scope="row" className="font-semibold text-white">
                {item.label}
              </th>
              <td className="tabular text-xs">{item.key}</td>
              <td className="tabular font-bold text-white">{item.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PlanAnalyticsChart(props: { readonly series: readonly DistributionCount[] }) {
  const [showTable, setShowTable] = useState(false);
  const maxValue = Math.max(1, ...props.series.map((item) => item.count));

  return (
    <section aria-labelledby="plan-analytics-heading" className="analytics-chart-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="plan-analytics-heading" className="font-editorial text-2xl text-white">
            Policy &amp; Evidence Breakdown
          </h3>
          <p className="text-xs text-slate-300">
            Visual comparison of action authorization states and independent verification outcomes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowTable((prev) => !prev);
          }}
          className="btn-ghost"
          aria-pressed={showTable}
        >
          {showTable ? (
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Table2 className="h-4 w-4" aria-hidden="true" />
          )}
          {showTable ? 'View as visual chart' : 'View as data table'}
        </button>
      </div>

      {showTable ? (
        <SeriesTableView series={props.series} />
      ) : (
        <SeriesSvgView series={props.series} maxValue={maxValue} />
      )}
    </section>
  );
}

'use client';

import { ArrowRight, Pause, Play, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { FEATURE_PILLARS, type FeaturePillar } from './feature-pillars';

function computeNextTabIndex(key: string, current: number, length: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') {
    return (current + 1) % length;
  }
  if (key === 'ArrowLeft' || key === 'ArrowUp') {
    return (current - 1 + length) % length;
  }
  if (key === 'Home') {
    return 0;
  }
  if (key === 'End') {
    return length - 1;
  }
  return null;
}

function PanelFooter(props: { readonly pillar: FeaturePillar; readonly progressPct: number }) {
  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <span className="font-semibold text-slate-700">{props.pillar.metricLabel}</span>
        <span className="tabular font-bold text-slate-950">{props.pillar.metricValue}</span>
      </div>
      <svg viewBox="0 0 100 6" aria-hidden="true" className="feature-progress-track">
        <rect x="0" y="0" height="6" width={props.progressPct} fill="var(--accent-primary)" />
      </svg>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <code className="text-xs text-slate-600">{props.pillar.source}</code>
        <Link href="/app" className="landing-cta">
          Launch Workspace
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

function FeatureTabPanel(props: {
  readonly pillar: FeaturePillar;
  readonly progressPct: number;
  readonly paused: boolean;
  readonly onTogglePause: () => void;
}) {
  return (
    <div
      id="feature-switcher-panel"
      role="tabpanel"
      aria-labelledby={`feature-tab-${props.pillar.id}`}
      className="feature-tab-panel"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="status-badge status-badge--info">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified Architecture Pillar
          </span>
          <button type="button" onClick={props.onTogglePause} className="btn-ghost" aria-pressed={props.paused}>
            {props.paused ? (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {props.paused ? 'Resume Rotation' : 'Pause Rotation'}
          </button>
        </div>
        <h3 className="font-editorial text-2xl text-slate-950">{props.pillar.label}</h3>
        <p className="text-sm leading-relaxed text-slate-700">{props.pillar.summary}</p>
        <p className="text-sm leading-relaxed text-slate-600">{props.pillar.detail}</p>
      </div>
      <PanelFooter pillar={props.pillar} progressPct={props.progressPct} />
    </div>
  );
}

function advanceTick(prev: number, onNextTab: () => void): number {
  if (prev >= 100) {
    onNextTab();
    return 10;
  }
  return prev + 10;
}

function useAutoRotatePillar(paused: boolean, onNextTab: () => void): [number, (val: number) => void] {
  const [progressPct, setProgressPct] = useState(20);
  const nextRef = useRef(onNextTab);

  useEffect(() => {
    nextRef.current = onNextTab;
  }, [onNextTab]);

  useEffect(() => {
    const reduced =
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (paused || reduced) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setProgressPct((prev) => advanceTick(prev, nextRef.current));
    }, 600);
    return () => {
      window.clearInterval(timer);
    };
  }, [paused]);

  return [progressPct, setProgressPct];
}

function FeatureTabList(props: { readonly activeIndex: number; readonly onSelectIndex: (idx: number) => void }) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  return (
    <div role="tablist" aria-label="CivicBridge triage safeguards" className="feature-tab-list">
      {FEATURE_PILLARS.map((pillar, idx) => {
        const selected = idx === props.activeIndex;
        return (
          <button
            key={pillar.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`feature-tab-${pillar.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls="feature-switcher-panel"
            tabIndex={selected ? 0 : -1}
            onClick={() => {
              props.onSelectIndex(idx);
            }}
            onKeyDown={(event) => {
              const next = computeNextTabIndex(event.key, idx, FEATURE_PILLARS.length);
              if (next !== null) {
                event.preventDefault();
                props.onSelectIndex(next);
                tabRefs.current[next]?.focus();
              }
            }}
            className="feature-tab-btn"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-950">{pillar.label}</span>
              <span className="tabular text-xs font-semibold text-slate-600">{`0${String(idx + 1)}`}</span>
            </div>
            <p className="mt-1 text-xs text-slate-700">{pillar.summary}</p>
          </button>
        );
      })}
    </div>
  );
}

export function FeatureSwitcher() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progressPct, setProgressPct] = useAutoRotatePillar(paused, () => {
    setActiveIndex((idx) => (idx + 1) % FEATURE_PILLARS.length);
  });

  const currentPillar = FEATURE_PILLARS[activeIndex] ?? FEATURE_PILLARS[0];

  return (
    <section aria-labelledby="pillars-heading" className="landing-band">
      <div>
        <h2 id="pillars-heading" className="font-editorial text-3xl text-slate-950">
          Four Deterministic Safeguards Around Every Triage Request
        </h2>
        <p className="mt-1 text-sm text-slate-700">
          Use arrow keys, Home, or End to inspect how unstructured inputs become auditable action checklists.
        </p>
      </div>
      <div className="feature-switcher-grid">
        <FeatureTabList
          activeIndex={activeIndex}
          onSelectIndex={(idx) => {
            setActiveIndex(idx);
            setProgressPct(20);
          }}
        />
        <FeatureTabPanel
          pillar={currentPillar}
          progressPct={progressPct}
          paused={paused}
          onTogglePause={() => {
            setPaused((prev) => !prev);
          }}
        />
      </div>
    </section>
  );
}

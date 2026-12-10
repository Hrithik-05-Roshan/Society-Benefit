'use client';

import { ArrowRight, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { IMPACT_METRICS, LANDING_FAQS, type FaqEntry } from './landing-meta';

function ImpactMetricsBand() {
  return (
    <section aria-labelledby="impact-heading" className="muse-midnight-band">
      <div className="landing-band">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-slate-300">
            Verified Engineering Guarantees
          </p>
          <h2 id="impact-heading" className="font-editorial mt-2 text-4xl text-white sm:text-5xl">
            Safety built in code, never left to prompt luck.
          </h2>
        </div>

        <div className="muse-stats-grid">
          {IMPACT_METRICS.map((metric) => (
            <article key={metric.label} className="muse-stat-card">
              <p className="muse-stat-num tabular">{metric.numeral}</p>
              <h3 className="mt-3 text-base font-bold text-white">{metric.label}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{metric.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FaqAccordionRow(props: {
  readonly item: FaqEntry;
  readonly expanded: boolean;
  readonly onToggle: () => void;
}) {
  const { item, expanded } = props;
  return (
    <div className="muse-faq-item">
      <h3>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={`${item.id}-panel`}
          onClick={props.onToggle}
          className="muse-faq-trigger"
        >
          <span>{item.question}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </h3>
      {expanded && (
        <div id={`${item.id}-panel`} className="pb-4 text-sm leading-relaxed text-slate-700">
          {item.answer}
        </div>
      )}
    </div>
  );
}

function FaqAccordionBand() {
  const [openId, setOpenId] = useState<string>(LANDING_FAQS[0].id);

  return (
    <section aria-labelledby="faq-heading" className="muse-soft-band">
      <div className="landing-band">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-slate-600">
            Frequently Asked Questions
          </p>
          <h2 id="faq-heading" className="font-editorial mt-2 text-4xl text-slate-950">
            How CivicBridge earns operator trust.
          </h2>
        </div>

        <div className="muse-faq-list">
          {LANDING_FAQS.map((item) => (
            <FaqAccordionRow
              key={item.id}
              item={item}
              expanded={openId === item.id}
              onToggle={() => {
                setOpenId((prev) => (prev === item.id ? '' : item.id));
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCtaBand() {
  return (
    <section aria-labelledby="final-cta-heading" className="muse-dark-band">
      <div className="landing-band">
        <div className="muse-cta-banner">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-widest text-slate-300">Ready to Triage</p>
            <h2 id="final-cta-heading" className="font-editorial mt-2 text-4xl text-white sm:text-5xl">
              Turn an urgent situation into a verified brief now.
            </h2>
          </div>
          <Link href="/app" className="muse-cta-white" data-cursor="Launch">
            <span>Launch Triage Command</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function ImpactAndFaqSection() {
  return (
    <>
      <ImpactMetricsBand />
      <FaqAccordionBand />
      <FinalCtaBand />
    </>
  );
}

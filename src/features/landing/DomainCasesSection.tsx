'use client';

import { ArrowRight, CheckCircle2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { DOMAIN_CASE_STUDIES, type DomainCaseStudy } from './landing-content';

function DomainCaseCard(props: { readonly item: DomainCaseStudy }) {
  const { item } = props;
  return (
    <article className="muse-case-card" data-cursor="Triage">
      <div className="muse-case-media">
        <Image src={item.imageSrc} alt={item.imageAlt} width={960} height={640} className="muse-case-photo" />
        <span className="muse-case-overlay-tag">{item.badgeText}</span>
      </div>

      <div className="muse-case-body">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
            <span className="font-mono tracking-widest">{item.indexLabel}</span>
            <span>{item.domain}</span>
          </div>
          <h3 className="font-editorial text-3xl text-white">{item.title}</h3>
          <p className="text-sm leading-relaxed text-slate-200">{item.summary}</p>
          <ul className="space-y-1.5 pt-2 text-xs text-slate-200">
            {item.safeguards.map((guard) => (
              <li key={guard} className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>{guard}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
          <span className="text-xs text-slate-400">{item.photoCredit}</span>
          <Link href="/app" className="muse-cta-white">
            <span>Test Scenario in Command</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function DomainCasesSection() {
  return (
    <section aria-labelledby="domain-cases-heading" className="muse-dark-band">
      <div className="landing-band">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-slate-300">
            Real-World Societal Domains
          </p>
          <h2 id="domain-cases-heading" className="font-editorial mt-2 text-4xl text-white sm:text-5xl">
            Built for high-stakes medical, weather, and civic moments.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Every visual domain maps directly to a built-in synthetic test scenario inside Triage Command so you can
            verify safety behavior in one click.
          </p>
        </div>

        <div className="muse-cases-stack">
          {DOMAIN_CASE_STUDIES.map((item) => (
            <DomainCaseCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

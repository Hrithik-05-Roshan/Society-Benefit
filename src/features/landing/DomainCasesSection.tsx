'use client';

import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { DOMAIN_CASE_STUDIES, type DomainCaseStudy } from './landing-content';

function DomainCaseCard(props: { readonly item: DomainCaseStudy }) {
  const { item } = props;
  return (
    <article className="muse-case-card" data-cursor="Try">
      <div className="muse-case-media">
        <Image src={item.imageSrc} alt={item.imageAlt} width={960} height={640} className="muse-case-photo" />
        <span className="muse-case-overlay-tag">{item.badgeText}</span>
      </div>

      <div className="muse-case-body">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
            <span className="font-mono">{item.indexLabel}</span>
            <span>{item.domain}</span>
          </div>
          <h3 className="font-editorial text-2xl text-white sm:text-3xl">{item.title}</h3>
          <p className="text-sm leading-relaxed text-slate-200">{item.summary}</p>
        </div>

        <div className="pt-2">
          <Link href="/app" className="muse-cta-white">
            <span>Try This Example</span>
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
        <div className="max-w-xl">
          <h2 id="domain-cases-heading" className="font-editorial text-3xl text-white sm:text-4xl">
            Real situations you can check right now
          </h2>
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

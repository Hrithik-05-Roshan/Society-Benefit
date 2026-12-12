import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { DOMAIN_CASE_STUDIES, type DomainCaseStudy } from './landing-content';

function DomainCaseCard(props: { readonly item: DomainCaseStudy }) {
  const { item } = props;
  return (
    <article className="cb-case-card group">
      <div className="cb-workflow-media relative">
        <Image
          src={item.imageSrc}
          alt={item.imageAlt}
          width={720}
          height={450}
          className="cb-workflow-photo transition-transform duration-300 group-hover:scale-105"
        />
        <span className="cb-card-step-chip">{item.severityTag}</span>
      </div>
      <div className="cb-case-body">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-mono font-bold text-slate-800">{item.indexLabel}</span>
            <span className="font-semibold text-blue-800">{item.domain}</span>
          </div>
          <h3 className="text-lg font-bold text-slate-950">{item.title}</h3>
          <p className="text-sm leading-relaxed text-slate-700">{item.summary}</p>
        </div>
        <div>
          <Link href="/app" className="btn-ghost">
            Run This Scenario
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function DomainCasesSection() {
  return (
    <section id="scenarios" aria-labelledby="domain-cases-heading" className="cb-soft-section">
      <div className="landing-band">
        <div className="max-w-2xl">
          <p className="cb-section-eyebrow">Real-World Scenarios</p>
          <h2 id="domain-cases-heading" className="font-editorial text-2xl text-slate-950 sm:text-3xl">
            Built for high-stakes household &amp; community emergencies
          </h2>
        </div>
        <div className="cb-cases-grid">
          {DOMAIN_CASE_STUDIES.map((item) => (
            <DomainCaseCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

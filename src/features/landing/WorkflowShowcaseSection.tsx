import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { WORKFLOW_STEPS, type WorkflowStepItem } from './landing-content';

function WorkflowStepCard(props: { readonly item: WorkflowStepItem }) {
  const { item } = props;
  return (
    <article className="cb-workflow-card">
      <div className="cb-workflow-media">
        <Image src={item.imageSrc} alt={item.imageAlt} width={720} height={450} className="cb-workflow-photo" />
      </div>
      <div className="cb-workflow-body">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-sm font-bold text-slate-700">{item.step}</span>
          <span className="status-badge status-badge--info">{item.tag}</span>
        </div>
        <h3 className="text-lg font-bold tracking-tight text-slate-950">{item.title}</h3>
        <p className="text-sm leading-relaxed text-slate-700">{item.summary}</p>
      </div>
    </article>
  );
}

export function WorkflowShowcaseSection() {
  return (
    <section aria-labelledby="how-it-works-heading" className="cb-light-section">
      <div className="landing-band">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <h2 id="how-it-works-heading" className="font-editorial text-2xl text-slate-950 sm:text-3xl">
              Kaise kaam karta hai? Bas 3 simple steps!
            </h2>
          </div>
          <Link href="/app" className="btn-ghost">
            Abhi Try Karo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="cb-workflow-grid">
          {WORKFLOW_STEPS.map((item) => (
            <WorkflowStepCard key={item.step} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

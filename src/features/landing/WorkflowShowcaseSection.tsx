'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, type RefObject } from 'react';
import { canRunInteractiveMotion } from '@/features/motion';
import { MARQUEE_AUTHORITIES, WORKFLOW_STEPS, type WorkflowStepItem } from './landing-content';

function AuthorityMarqueeStrip() {
  const repeated = [...MARQUEE_AUTHORITIES, ...MARQUEE_AUTHORITIES];
  return (
    <div className="muse-marquee-strip" aria-label="Integrated verification authorities">
      <div className="muse-marquee-track">
        {repeated.map((label, idx) => (
          <span key={`${label}-${String(idx)}`} className="muse-marquee-chip">
            <span>{label}</span>
            <span aria-hidden="true">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function WorkflowStepCard(props: { readonly item: WorkflowStepItem }) {
  const { item } = props;
  return (
    <article className="muse-workflow-card" data-workflow-card data-cursor={item.cursorLabel}>
      <div className="muse-workflow-media">
        <Image src={item.imageSrc} alt={item.imageAlt} width={720} height={450} className="muse-workflow-photo" />
      </div>
      <div className="muse-workflow-body">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-editorial-italic text-3xl text-slate-950">{item.step}</span>
            <span className="status-badge status-badge--info">{item.tag}</span>
          </div>
          <h3 className="text-xl font-bold tracking-tight text-slate-950">{item.title}</h3>
          <p className="text-sm leading-relaxed text-slate-700">{item.summary}</p>
        </div>
        <p className="border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-600">{item.detail}</p>
      </div>
    </article>
  );
}

function useWorkflowReveal(sectionRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const scope = sectionRef.current;
    if (!scope || !canRunInteractiveMotion()) {
      return undefined;
    }
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from('[data-workflow-card]', {
        y: 26,
        duration: 0.65,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: scope, start: 'top 80%', once: true },
      });
    }, scope);
    return () => {
      ctx.revert();
    };
  }, [sectionRef]);
}

export function WorkflowShowcaseSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  useWorkflowReveal(sectionRef);

  return (
    <>
      <AuthorityMarqueeStrip />
      <section ref={sectionRef} aria-labelledby="how-it-works-heading" className="muse-light-band">
        <div className="landing-band">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-slate-600">
                What CivicBridge Does · 30-Second Clarity
              </p>
              <h2 id="how-it-works-heading" className="font-editorial mt-2 text-4xl text-slate-950 sm:text-5xl">
                Chaos in. Evidence-verified, policy-gated action out.
              </h2>
            </div>
            <Link href="/app" className="btn-ghost" data-cursor="Try">
              Launch Live Triage
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="muse-workflow-grid">
            {WORKFLOW_STEPS.map((item) => (
              <WorkflowStepCard key={item.step} item={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

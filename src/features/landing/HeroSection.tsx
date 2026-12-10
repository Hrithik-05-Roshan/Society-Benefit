'use client';

import gsap from 'gsap';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { canRunInteractiveMotion } from '@/features/motion';
import { HeroPreviewCard } from './HeroPreviewCard';
import { HeroSkyCanvas } from './HeroSkyCanvas';
import { RollLabel } from './LandingHeader';

function HeroCopyColumn() {
  return (
    <div>
      <p className="hero-eyebrow" data-hero-stagger>
        <ShieldAlert className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
        Emergency? Call 911 · Crisis: 988 · Local Aid: 211
      </p>
      <h1 id="hero-title" className="hero-title" data-hero-stagger>
        Turn messy urgent situations into <span className="hero-title-accent">clear, safe</span> next steps.
      </h1>
      <p className="hero-copy" data-hero-stagger>
        Paste notes, speak out loud, or upload a prescription photo or utility notice. CivicBridge checks safety rules,
        FDA drug labels, and live weather alerts—so you know what to do next.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3" data-hero-stagger>
        <Link href="/app" className="muse-cta-white" data-cursor="Start">
          <RollLabel text="Open Triage Command" />
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export function HeroSection() {
  const rootRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const scope = rootRef.current;
    if (!scope || !canRunInteractiveMotion()) {
      return undefined;
    }
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-stagger]', {
        y: 20,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, scope);
    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section ref={rootRef} aria-labelledby="hero-title" className="hero-section">
      <HeroSkyCanvas />
      <div className="hero-inner">
        <HeroCopyColumn />
        <div data-hero-stagger>
          <HeroPreviewCard />
        </div>
      </div>
    </section>
  );
}

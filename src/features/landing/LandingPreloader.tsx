'use client';

import gsap from 'gsap';
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { canRunPreloader } from '@/features/motion';

function subscribeNoop(): () => void {
  return () => undefined;
}

function shouldSkipPreloader(): boolean {
  return !canRunPreloader();
}

function CivicBridgeWordmark() {
  return (
    <div className="cb-preloader-brand">
      <svg viewBox="0 0 44 44" className="cb-preloader-mark" aria-hidden="true" fill="none">
        <path
          d="M22 4L38 10V21C38 30.8 31.1 37.8 22 41C12.9 37.8 6 30.8 6 21V10L22 4Z"
          stroke="currentColor"
          strokeWidth="2.6"
        />
        <path
          d="M12.5 23.5C15.8 18.8 18.8 18.8 22 23.5C25.2 28.2 28.2 28.2 31.5 23.5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      <span className="cb-preloader-wordmark">CivicBridge</span>
    </div>
  );
}

function usePreloaderReveal(params: {
  readonly overlayRef: RefObject<HTMLDivElement | null>;
  readonly skip: boolean;
  readonly setPercent: (next: number) => void;
  readonly setDone: (next: boolean) => void;
}): void {
  const { overlayRef, skip, setPercent, setDone } = params;

  useEffect(() => {
    const node = overlayRef.current;
    if (skip || !node) {
      return undefined;
    }

    const counter = { value: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        setDone(true);
      },
    });
    const fallbackTimer = window.setTimeout(() => {
      setPercent(100);
      setDone(true);
    }, 2400);

    tl.to(counter, {
      value: 100,
      duration: 0.85,
      ease: 'power2.out',
      onUpdate: () => {
        setPercent(Math.round(counter.value));
      },
    }).to(node, { yPercent: -100, duration: 0.65, ease: 'power4.inOut' }, '+=0.08');

    return () => {
      window.clearTimeout(fallbackTimer);
      tl.kill();
    };
  }, [overlayRef, skip, setPercent, setDone]);
}

export function LandingPreloader() {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const skip = useSyncExternalStore(subscribeNoop, shouldSkipPreloader, () => false);
  const [percent, setPercent] = useState(0);
  const [done, setDone] = useState(false);

  usePreloaderReveal({ overlayRef, skip, setPercent, setDone });

  if (skip || done) {
    return null;
  }

  return (
    <div ref={overlayRef} className="cb-preloader" aria-hidden="true" data-testid="landing-preloader">
      <div className="cb-preloader-center">
        <CivicBridgeWordmark />
      </div>
      <div className="cb-preloader-footer">
        <span className="cb-preloader-tagline">Verified Societal Triage</span>
        <span className="cb-preloader-percent tabular">{percent}%</span>
      </div>
    </div>
  );
}

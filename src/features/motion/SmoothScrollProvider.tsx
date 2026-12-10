'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect, type ReactNode } from 'react';
import { canRunSmoothScroll } from './motion-prefs';

export function SmoothScrollProvider(props: { readonly children: ReactNode }) {
  useEffect(() => {
    if (!canRunSmoothScroll()) {
      return undefined;
    }

    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });

    lenis.on('scroll', () => {
      ScrollTrigger.update();
    });
    const onTick = (timeSeconds: number) => {
      lenis.raf(timeSeconds * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, []);

  return <>{props.children}</>;
}

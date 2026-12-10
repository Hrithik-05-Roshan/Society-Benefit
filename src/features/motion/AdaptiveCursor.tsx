'use client';

import gsap from 'gsap';
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { canUseCircleCursor } from './motion-prefs';

type CursorMode = 'default' | 'interactive' | 'pill';

interface HoverDescriptor {
  readonly mode: CursorMode;
  readonly label: string;
}

function subscribeNoop(): () => void {
  return () => undefined;
}

function resolveHoverDescriptor(target: EventTarget | null): HoverDescriptor {
  if (!(target instanceof Element)) {
    return { mode: 'default', label: '' };
  }
  const pillNode = target.closest('[data-cursor]');
  if (pillNode) {
    const label = pillNode.getAttribute('data-cursor')?.trim() ?? '';
    return { mode: label ? 'pill' : 'interactive', label };
  }
  const interactive = target.closest('a, button, [role="tab"], summary, input, textarea, select, label');
  return interactive ? { mode: 'interactive', label: '' } : { mode: 'default', label: '' };
}

function attachCursorListeners(params: {
  readonly dot: HTMLDivElement;
  readonly ring: HTMLDivElement;
  readonly setMode: (next: CursorMode) => void;
  readonly setLabel: (next: string) => void;
  readonly setPressed: (next: boolean) => void;
  readonly setVisible: (next: boolean) => void;
}): () => void {
  const moveDotX = gsap.quickTo(params.dot, 'x', { duration: 0.14, ease: 'power3.out' });
  const moveDotY = gsap.quickTo(params.dot, 'y', { duration: 0.14, ease: 'power3.out' });
  const moveRingX = gsap.quickTo(params.ring, 'x', { duration: 0.36, ease: 'power3.out' });
  const moveRingY = gsap.quickTo(params.ring, 'y', { duration: 0.36, ease: 'power3.out' });

  const onMove = (event: PointerEvent) => {
    moveDotX(event.clientX);
    moveDotY(event.clientY);
    moveRingX(event.clientX);
    moveRingY(event.clientY);
    params.setVisible(true);
    const descriptor = resolveHoverDescriptor(event.target);
    params.setMode(descriptor.mode);
    params.setLabel(descriptor.label);
  };

  const onDown = () => {
    params.setPressed(true);
  };
  const onUp = () => {
    params.setPressed(false);
  };
  const onLeave = () => {
    params.setVisible(false);
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeave);

  return () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    document.documentElement.removeEventListener('mouseleave', onLeave);
  };
}

function useCursorLifecycle(params: {
  readonly enabled: boolean;
  readonly dotRef: RefObject<HTMLDivElement | null>;
  readonly ringRef: RefObject<HTMLDivElement | null>;
  readonly setMode: (next: CursorMode) => void;
  readonly setLabel: (next: string) => void;
  readonly setPressed: (next: boolean) => void;
  readonly setVisible: (next: boolean) => void;
}): void {
  const { enabled, dotRef, ringRef, setMode, setLabel, setPressed, setVisible } = params;
  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!enabled || !dot || !ring) {
      return undefined;
    }
    document.documentElement.classList.add('has-circle-cursor');
    const detach = attachCursorListeners({ dot, ring, setMode, setLabel, setPressed, setVisible });
    return () => {
      detach();
      document.documentElement.classList.remove('has-circle-cursor');
    };
  }, [enabled, dotRef, ringRef, setMode, setLabel, setPressed, setVisible]);
}

export function AdaptiveCursor() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const enabled = useSyncExternalStore(subscribeNoop, canUseCircleCursor, () => false);
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [mode, setMode] = useState<CursorMode>('default');
  const [label, setLabel] = useState('');

  useCursorLifecycle({ enabled, dotRef, ringRef, setMode, setLabel, setPressed, setVisible });

  if (!enabled) {
    return null;
  }

  return (
    <div
      className="cb-cursor-layer"
      data-visible={visible ? 'true' : 'false'}
      data-mode={mode}
      data-pressed={pressed ? 'true' : 'false'}
      aria-hidden="true"
    >
      <div ref={ringRef} className="cb-cursor-ring">
        {label ? <span className="cb-cursor-label">{label}</span> : null}
      </div>
      <div ref={dotRef} className="cb-cursor-dot" />
    </div>
  );
}

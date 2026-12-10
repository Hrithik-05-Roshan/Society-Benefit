export function canRunInteractiveMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return !reduced && !navigator.webdriver;
}

export function canRunPreloader(): boolean {
  return canRunInteractiveMotion();
}

export function canRunSmoothScroll(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function' ||
    typeof ResizeObserver !== 'function'
  ) {
    return false;
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function canUseCircleCursor(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return finePointer && !reducedMotion;
}

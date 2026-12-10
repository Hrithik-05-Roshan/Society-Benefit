import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import gsap from 'gsap';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeroSection } from '@/features/landing/HeroSection';
import { ImpactAndFaqSection } from '@/features/landing/ImpactAndFaqSection';
import { LandingHeader } from '@/features/landing/LandingHeader';
import { LandingPageView } from '@/features/landing/LandingPageView';
import { LandingPreloader } from '@/features/landing/LandingPreloader';
import { WorkflowShowcaseSection } from '@/features/landing/WorkflowShowcaseSection';
import {
  AdaptiveCursor,
  canRunInteractiveMotion,
  canRunPreloader,
  canRunSmoothScroll,
  canUseCircleCursor,
  SmoothScrollProvider,
} from '@/features/motion';

function stubMedia(matchesFine: boolean, matchesReduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduced-motion') ? matchesReduced : matchesFine,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(() => false),
  }));
}

function stubResizeObserver() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
}

function setGsapTimelinesProgress(progress: number) {
  for (const child of gsap.globalTimeline.getChildren(false, false, true)) {
    child.progress(progress);
  }
}

describe('Motion Runtime, Preloader, Interactive Menu, Workflow Showcase & Dark Contrast', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.documentElement.classList.remove('has-circle-cursor');
  });

  it('evaluates motion capability helpers cleanly across JSDOM, reduced motion, and desktop environments', () => {
    expect(canRunInteractiveMotion()).toBe(false);
    expect(canRunSmoothScroll()).toBe(false);
    expect(canUseCircleCursor()).toBe(false);

    stubMedia(true, true);
    expect(canRunInteractiveMotion()).toBe(false);
    expect(canRunPreloader()).toBe(false);
    expect(canRunSmoothScroll()).toBe(false);
    expect(canUseCircleCursor()).toBe(false);

    stubMedia(true, false);
    expect(canRunInteractiveMotion()).toBe(true);
    expect(canRunPreloader()).toBe(true);
    expect(canUseCircleCursor()).toBe(true);
    stubResizeObserver();
    expect(canRunSmoothScroll()).toBe(true);
  });

  it('mounts SmoothScrollProvider cleanly when active motion is permitted and skips when reduced', () => {
    stubMedia(true, true);
    const reducedRender = render(
      <SmoothScrollProvider>
        <span>Reduced Child</span>
      </SmoothScrollProvider>,
    );
    expect(screen.getByText('Reduced Child')).toBeInTheDocument();
    reducedRender.unmount();

    stubMedia(true, false);
    stubResizeObserver();
    const activeRender = render(
      <SmoothScrollProvider>
        <span>Smooth Child</span>
      </SmoothScrollProvider>,
    );
    expect(screen.getByText('Smooth Child')).toBeInTheDocument();
    fireEvent.scroll(window);
    activeRender.unmount();
  });

  it('renders AdaptiveCursor with dot/ring circle modes on pointer move and cleans up on unmount', () => {
    stubMedia(true, true);
    const hiddenRender = render(<AdaptiveCursor />);
    expect(hiddenRender.container.firstChild).toBeNull();
    hiddenRender.unmount();

    stubMedia(true, false);
    const { container, unmount } = render(
      <div>
        <AdaptiveCursor />
        <button type="button" data-cursor="Inspect">
          Target Card
        </button>
        <a href="#target-action">Action Link</a>
        <div data-cursor="">Empty Attr</div>
      </div>,
    );

    const layer = container.querySelector('.cb-cursor-layer');
    expect(layer).toBeInTheDocument();
    expect(document.documentElement.classList.contains('has-circle-cursor')).toBe(true);

    const pillBtn = screen.getByRole('button', { name: 'Target Card' });
    fireEvent.pointerMove(pillBtn, { clientX: 120, clientY: 200 });
    expect(layer).toHaveAttribute('data-mode', 'pill');
    expect(layer).toHaveAttribute('data-visible', 'true');
    expect(screen.getByText('Inspect')).toBeInTheDocument();

    const emptyAttr = screen.getByText('Empty Attr');
    fireEvent.pointerMove(emptyAttr, { clientX: 140, clientY: 210 });
    expect(layer).toHaveAttribute('data-mode', 'interactive');

    const link = screen.getByRole('link', { name: 'Action Link' });
    fireEvent.pointerMove(link, { clientX: 160, clientY: 220 });
    expect(layer).toHaveAttribute('data-mode', 'interactive');

    fireEvent.pointerMove(window, { clientX: 5, clientY: 5 });
    expect(layer).toHaveAttribute('data-mode', 'default');

    fireEvent.pointerMove(document.body, { clientX: 10, clientY: 10 });
    expect(layer).toHaveAttribute('data-mode', 'default');

    fireEvent.pointerDown(document.body);
    expect(layer).toHaveAttribute('data-pressed', 'true');
    fireEvent.pointerUp(document.body);
    expect(layer).toHaveAttribute('data-pressed', 'false');

    fireEvent.mouseLeave(document.documentElement);
    expect(layer).toHaveAttribute('data-visible', 'false');

    unmount();
    expect(document.documentElement.classList.contains('has-circle-cursor')).toBe(false);
  });

  it('runs LandingPreloader 0%-to-100% animation and skips immediately under reduced motion', async () => {
    stubMedia(true, true);
    const skipped = render(<LandingPreloader />);
    expect(skipped.queryByTestId('landing-preloader')).not.toBeInTheDocument();
    skipped.unmount();

    stubMedia(true, false);
    render(<LandingPreloader />);
    expect(screen.getByTestId('landing-preloader')).toBeInTheDocument();
    expect(screen.getByText('CivicBridge')).toBeInTheDocument();

    act(() => {
      setGsapTimelinesProgress(0.25);
    });
    expect(screen.getByTestId('landing-preloader')).toBeInTheDocument();

    act(() => {
      setGsapTimelinesProgress(0.65);
    });
    expect(screen.getByText(/100%/)).toBeInTheDocument();

    act(() => {
      setGsapTimelinesProgress(1);
    });
    expect(screen.queryByTestId('landing-preloader')).not.toBeInTheDocument();

    vi.useFakeTimers();
    const fallbackMount = render(<LandingPreloader />);
    expect(fallbackMount.getByTestId('landing-preloader')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    expect(fallbackMount.queryByTestId('landing-preloader')).not.toBeInTheDocument();
  });

  it('handles LandingHeader scroll transition, MENU dialog overlay tabs, and Escape focus restore', async () => {
    const user = userEvent.setup({ delay: null });
    render(<LandingHeader />);

    Object.defineProperty(window, 'scrollY', { value: 64, writable: true, configurable: true });
    fireEvent.scroll(window);
    expect(document.querySelector('.landing-header')).toHaveAttribute('data-scrolled', 'true');

    const menuTrigger = screen.getByRole('button', { name: /MENU/i });
    await user.click(menuTrigger);
    expect(screen.getByTestId('landing-menu-dialog')).toBeInTheDocument();

    const secondTab = screen.getByRole('tab', { name: /Evidence Ledger/i });
    fireEvent.mouseEnter(secondTab);
    fireEvent.focus(secondTab);
    await user.click(secondTab);
    expect(screen.getByRole('link', { name: /Open Evidence Ledger/i })).toHaveAttribute('href', '/app/evidence');

    fireEvent.keyDown(window, { key: 'Tab' });
    expect(screen.getByTestId('landing-menu-dialog')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('landing-menu-dialog')).not.toBeInTheDocument();
    expect(menuTrigger).toHaveFocus();

    await user.click(menuTrigger);
    await user.click(screen.getByRole('button', { name: /Close navigation menu/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('landing-menu-dialog')).not.toBeInTheDocument();
    });
    expect(menuTrigger).toHaveFocus();
  });

  it('renders GSAP HeroSection, WorkflowShowcaseSection, and LandingPageView domain images & FAQ accordion', async () => {
    const user = userEvent.setup({ delay: null });
    stubMedia(true, false);

    render(
      <>
        <HeroSection />
        <WorkflowShowcaseSection />
      </>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Turn messy urgent situations/i);
    expect(screen.getByAltText(/Caregiver holding hands/i)).toBeInTheDocument();

    const pageRender = render(<LandingPageView />);
    expect(screen.getAllByAltText(/Orange prescription medication bottles/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByAltText(/Flooded city roadway/i)).toBeInTheDocument();
    expect(screen.getByAltText(/Electrical utility linemen/i)).toBeInTheDocument();
    pageRender.unmount();

    render(<ImpactAndFaqSection />);
    const secondFaq = screen.getByRole('button', { name: /Does CivicBridge replace 911/i });
    expect(secondFaq).toHaveAttribute('aria-expanded', 'false');
    await user.click(secondFaq);
    expect(secondFaq).toHaveAttribute('aria-expanded', 'true');
    await user.click(secondFaq);
    expect(secondFaq).toHaveAttribute('aria-expanded', 'false');

    const ssrMarkup = renderToString(
      <SmoothScrollProvider>
        <AdaptiveCursor />
        <LandingPageView />
      </SmoothScrollProvider>,
    );
    expect(ssrMarkup).toContain('CivicBridge');
  });
});

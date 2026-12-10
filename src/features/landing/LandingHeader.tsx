'use client';

import { ArrowRight, Menu, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LandingMenuDialog } from './LandingMenuDialog';

function RollLabel(props: { readonly text: string }) {
  return (
    <>
      <span className="sr-only">{props.text}</span>
      <span className="muse-roll-text" aria-hidden="true">
        <span>{props.text}</span>
        <span>{props.text}</span>
      </span>
    </>
  );
}

function BrandLink() {
  return (
    <Link href="/" className="landing-brand">
      <span className="landing-brand-badge">
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      <span>
        <span className="landing-brand-title">CivicBridge</span>
        <span className="landing-brand-sub">Evidence-Verified Societal Triage</span>
      </span>
    </Link>
  );
}

function HeaderNavPills() {
  return (
    <nav aria-label="Primary landing navigation" className="landing-pill-nav">
      <Link href="/app" className="landing-pill-link">
        Triage Command
      </Link>
      <Link href="/app/evidence" className="landing-pill-link">
        Evidence Ledger
      </Link>
      <Link href="/app/rules" className="landing-pill-link">
        Safety Rules
      </Link>
      <Link href="/app/methodology" className="landing-pill-link">
        Methodology
      </Link>
    </nav>
  );
}

function useScrolledHeader(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
  return scrolled;
}

export function LandingHeader() {
  const scrolled = useScrolledHeader();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  return (
    <>
      <header className="landing-header" data-scrolled={scrolled ? 'true' : 'false'}>
        <div className="landing-header-inner">
          <BrandLink />
          <HeaderNavPills />
          <div className="landing-header-actions">
            <div className="muse-aurora-frame">
              <Link href="/app" className="muse-aurora-inner" data-cursor="Launch">
                <span>Open Triage Command</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => {
                setMenuOpen(true);
              }}
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              className="muse-menu-trigger"
            >
              <span>MENU</span>
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <LandingMenuDialog
        open={menuOpen}
        onClose={() => {
          setMenuOpen(false);
        }}
        returnFocusTo={() => {
          menuBtnRef.current?.focus();
        }}
      />
    </>
  );
}

export { RollLabel };

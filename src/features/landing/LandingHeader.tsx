'use client';

import { ArrowRight, Menu, ShieldCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { LANDING_NAV_LINKS } from './landing-content';

function MobileNavMenu(props: { readonly isOpen: boolean; readonly onClose: () => void }) {
  if (!props.isOpen) {
    return null;
  }
  return (
    <div id="landing-mobile-menu" className="landing-mobile-menu">
      <nav aria-label="Mobile navigation" className="landing-mobile-nav">
        {LANDING_NAV_LINKS.map((item) => (
          <Link key={item.href} href={item.href} onClick={props.onClose} className="landing-mobile-link">
            {item.label}
          </Link>
        ))}
        <Link href="/app" onClick={props.onClose} className="landing-cta w-full justify-center">
          Open Triage Command
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </nav>
    </div>
  );
}

function BrandLogoLink() {
  return (
    <Link href="/" className="landing-brand">
      <span className="landing-brand-badge">
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      <span>
        <span className="landing-brand-title">CivicBridge</span>
        <span className="landing-brand-sub">Safety &amp; Action Assistant</span>
      </span>
    </Link>
  );
}

export function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="landing-header">
      <div className="landing-header-inner">
        <BrandLogoLink />

        <nav aria-label="Primary navigation" className="landing-nav">
          {LANDING_NAV_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="landing-nav-link">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/app" className="landing-cta hidden sm:inline-flex">
            Open Triage Command
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setMenuOpen((prev) => !prev);
            }}
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-menu"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="landing-menu-toggle"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>
      <MobileNavMenu
        isOpen={menuOpen}
        onClose={() => {
          setMenuOpen(false);
        }}
      />
    </header>
  );
}

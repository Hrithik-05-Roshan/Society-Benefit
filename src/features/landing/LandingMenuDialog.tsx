'use client';

import { ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { MENU_CATEGORIES, type MenuCategoryItem } from './landing-meta';

function MenuCategoryList(props: { readonly activeIdx: number; readonly onSelect: (idx: number) => void }) {
  return (
    <div role="tablist" aria-label="Workspace sections">
      {MENU_CATEGORIES.map((item, idx) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={idx === props.activeIdx}
          onMouseEnter={() => {
            props.onSelect(idx);
          }}
          onFocus={() => {
            props.onSelect(idx);
          }}
          onClick={() => {
            props.onSelect(idx);
          }}
          className="muse-menu-tab"
        >
          <span className="font-editorial text-3xl text-white sm:text-4xl">{item.title}</span>
          <span className="font-mono text-xs tracking-widest text-slate-400">{item.index}</span>
        </button>
      ))}
    </div>
  );
}

function MenuCategoryPreview(props: { readonly item: MenuCategoryItem; readonly onNavigate: () => void }) {
  const { item } = props;
  return (
    <aside className="hero-preview-card space-y-4">
      <p className="font-mono text-xs uppercase tracking-widest text-slate-300">{item.index} · Route Focus</p>
      <h2 className="font-editorial text-3xl text-white">{item.title}</h2>
      <p className="text-sm leading-relaxed text-slate-200">{item.subtitle}</p>
      <div className="hero-metric-row">
        <span className="text-slate-300">Capabilities</span>
        <span className="font-semibold text-white">{item.apiFocus}</span>
      </div>
      <Link href={item.href} onClick={props.onNavigate} className="muse-cta-white">
        <span>{item.ctaLabel}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </aside>
  );
}

function MenuDialogHeader(props: { readonly onCloseAndRestore: () => void }) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef(props.onCloseAndRestore);

  useEffect(() => {
    closeRef.current = props.onCloseAndRestore;
  }, [props.onCloseAndRestore]);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 border-b border-white/15 pb-4">
      <span id="muse-menu-heading" className="font-mono text-xs uppercase tracking-widest text-slate-300">
        CivicBridge · Workspace Directory
      </span>
      <button
        ref={closeBtnRef}
        type="button"
        onClick={props.onCloseAndRestore}
        aria-label="Close navigation menu"
        className="muse-menu-trigger"
      >
        Close
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function LandingMenuDialog(props: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly returnFocusTo: () => void;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeItem = MENU_CATEGORIES[activeIdx] ?? MENU_CATEGORIES[0];

  if (!props.open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="muse-menu-heading"
      className="muse-menu-dialog"
      data-testid="landing-menu-dialog"
    >
      <MenuDialogHeader
        onCloseAndRestore={() => {
          props.onClose();
          props.returnFocusTo();
        }}
      />
      <div className="muse-menu-grid">
        <MenuCategoryList activeIdx={activeIdx} onSelect={setActiveIdx} />
        <MenuCategoryPreview item={activeItem} onNavigate={props.onClose} />
      </div>
    </div>
  );
}

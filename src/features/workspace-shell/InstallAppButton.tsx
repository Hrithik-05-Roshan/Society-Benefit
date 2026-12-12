'use client';

import { Download, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly prompt: () => Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

function registerServiceWorkerSafely(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  if (process.env.NODE_ENV !== 'production') {
    return;
  }
  void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
    // Optional progressive enhancement; ignore unsupported browsers.
  });
}

function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    registerServiceWorkerSafely();
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const promptInstall = async (): Promise<boolean> => {
    if (!deferredPrompt) {
      return false;
    }
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
    return true;
  };

  return { canNativeInstall: Boolean(deferredPrompt), isInstalled, promptInstall };
}

function InstallGuidePanel(props: { readonly onClose: () => void }) {
  return (
    <div
      role="region"
      aria-label="Mobile App and APK installation guide"
      className="mt-2 space-y-2 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-slate-800 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold text-indigo-950">Mobile App / Android APK</p>
        <button
          type="button"
          onClick={props.onClose}
          aria-label="Close install instructions"
          className="rounded p-0.5 text-slate-700 hover:bg-indigo-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <p className="leading-relaxed text-slate-700">
        <strong>1-Click Install:</strong> On Android Chrome, tap menu (&#8942;) and select <strong>Install app</strong>{' '}
        / <strong>Add to Home screen</strong>.
      </p>
      <p className="leading-relaxed text-slate-700">
        <strong>Android APK:</strong> Run{' '}
        <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] text-indigo-900">
          scripts/build-apk.ps1
        </code>{' '}
        to build a signed TWA <code>.apk</code>.
      </p>
    </div>
  );
}

function getInstallButtonClass(isInline: boolean): string {
  return isInline
    ? 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-indigo-300 bg-white px-5 py-2.5 text-sm font-semibold text-indigo-800 shadow-xs transition hover:border-indigo-500 hover:bg-indigo-50'
    : 'flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-900 hover:bg-indigo-100';
}

export function InstallAppButton(props?: { readonly variant?: 'sidebar' | 'inline' }) {
  const { canNativeInstall, isInstalled, promptInstall } = useInstallPrompt();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isInline = props?.variant === 'inline';

  return (
    <div className={isInline ? 'relative' : 'space-y-1'}>
      <button
        type="button"
        onClick={() => {
          void promptInstall().then((triggered) => {
            if (!triggered) {
              setShowGuide((prev) => !prev);
            }
          });
        }}
        className={getInstallButtonClass(isInline)}
      >
        {canNativeInstall ? (
          <Download className="h-4 w-4 text-indigo-700" aria-hidden="true" />
        ) : (
          <Smartphone className="h-4 w-4 text-indigo-700" aria-hidden="true" />
        )}
        {canNativeInstall ? 'Install Mobile App' : 'Get Mobile App / APK'}
      </button>
      {showGuide && (
        <div className={isInline ? 'mt-2 w-72 sm:absolute sm:left-0 sm:top-full sm:z-30' : ''}>
          <InstallGuidePanel
            onClose={() => {
              setShowGuide(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'CivicBridge — Unstructured-to-Verified Action Triage',
  description:
    'Gemini-powered societal triage bridge converting messy medical, weather, hazard, and civic inputs into evidence-verified, safe actions.',
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main triage workspace
        </a>
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { AdaptiveCursor, SmoothScrollProvider } from '@/features/motion';
import './globals.css';

export const metadata: Metadata = {
  title: 'CivicBridge — Unstructured-to-Verified Action Triage',
  description:
    'Gemini-powered societal triage bridge converting messy medical, weather, hazard, and civic inputs into evidence-verified, safe actions.',
  icons: {
    icon: '/favicon.svg',
  },
};

export default async function RootLayout({ children }: { readonly children: ReactNode }) {
  // Reading incoming request headers opts pages into per-request dynamic rendering so Next.js attaches proxy nonces.
  await headers();
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <SmoothScrollProvider>
          <AdaptiveCursor />
          {children}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}

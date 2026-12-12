import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#1d4ed8',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'CivicBridge — Clear, Evidence-Verified Safety Next Steps',
  description:
    'Convert messy medical notes, voice memos, medication photos, and weather warnings into clear, verified safety next steps.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'CivicBridge',
  },
  icons: {
    icon: '/favicon.svg',
    apple: '/icons/icon-192.svg',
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
        {children}
      </body>
    </html>
  );
}

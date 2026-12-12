import type { Metadata } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'CivicBridge — Clear, Evidence-Verified Safety Next Steps',
  description:
    'Convert messy medical notes, voice memos, medication photos, and weather warnings into clear, verified safety next steps.',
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
        {children}
      </body>
    </html>
  );
}

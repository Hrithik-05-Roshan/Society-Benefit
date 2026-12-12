import type { MetadataRoute } from 'next';

const MANIFEST_ICONS: MetadataRoute.Manifest['icons'] = [
  {
    src: '/icons/icon-192.svg',
    sizes: '192x192',
    type: 'image/svg+xml',
    purpose: 'any',
  },
  {
    src: '/icons/icon-512.svg',
    sizes: '512x512',
    type: 'image/svg+xml',
    purpose: 'any',
  },
  {
    src: '/icons/icon-512.svg',
    sizes: '512x512',
    type: 'image/svg+xml',
    purpose: 'maskable',
  },
];

const MANIFEST_SHORTCUTS: MetadataRoute.Manifest['shortcuts'] = [
  {
    name: 'New Triage Intake',
    short_name: 'Triage',
    description: 'Open Page 1 Situation Intake form',
    url: '/app',
  },
  {
    name: 'Safety Rules',
    short_name: 'Rules',
    description: 'Inspect deterministic emergency and clinical safety rules',
    url: '/app/rules',
  },
];

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CivicBridge — Safety Triage',
    short_name: 'CivicBridge',
    description:
      'Convert messy medical notes, voice memos, medication photos, and weather warnings into verified safety next steps.',
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f8fafc',
    theme_color: '#1d4ed8',
    categories: ['medical', 'health', 'utilities', 'productivity'],
    icons: MANIFEST_ICONS,
    shortcuts: MANIFEST_SHORTCUTS,
  };
}

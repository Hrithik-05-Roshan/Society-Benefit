export interface MenuCategoryItem {
  readonly id: string;
  readonly index: string;
  readonly title: string;
  readonly subtitle: string;
  readonly apiFocus: string;
  readonly href: string;
  readonly ctaLabel: string;
}

export const MENU_CATEGORIES: readonly [MenuCategoryItem, ...MenuCategoryItem[]] = [
  {
    id: 'cmd',
    index: '01',
    title: 'Triage Command',
    subtitle: 'Check urgent notes, spoken transcripts, and photos or PDFs in one place.',
    apiFocus: 'Safety Checks · FDA & Weather Verification',
    href: '/app',
    ctaLabel: 'Open Triage Command',
  },
  {
    id: 'evidence',
    index: '02',
    title: 'Evidence Ledger',
    subtitle: 'Review FDA drug label checks and National Weather Service alerts or export CSV.',
    apiFocus: 'Sortable Table · Safe CSV Export',
    href: '/app/evidence',
    ctaLabel: 'Open Evidence Ledger',
  },
  {
    id: 'rules',
    index: '03',
    title: 'Safety Rules',
    subtitle: 'See the built-in danger rules that block unsafe advice and flag 911 signs.',
    apiFocus: 'Red-Flag Guards · 911 / 988 / 211 Alerts',
    href: '/app/rules',
    ctaLabel: 'Inspect Safety Rules',
  },
  {
    id: 'methodology',
    index: '04',
    title: 'Methodology',
    subtitle: 'Review limits, privacy rules, and how checks separate verified facts from gaps.',
    apiFocus: 'Privacy & API Reference',
    href: '/app/methodology',
    ctaLabel: 'Read Methodology',
  },
];

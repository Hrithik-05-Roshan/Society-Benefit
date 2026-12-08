export type WorkspaceView = 'overview' | 'evidence' | 'rules' | 'methodology';

export interface WorkspaceNavItem {
  readonly view: WorkspaceView;
  readonly href: string;
  readonly label: string;
  readonly description: string;
}

export const WORKSPACE_NAV_ITEMS: readonly WorkspaceNavItem[] = [
  {
    view: 'overview',
    href: '/app',
    label: 'Triage Command',
    description: 'Multi-modal intake and verified action plan',
  },
  {
    view: 'evidence',
    href: '/app/evidence',
    label: 'Evidence Ledger',
    description: 'Sortable OpenFDA, NWS, and deterministic claims',
  },
  {
    view: 'rules',
    href: '/app/rules',
    label: 'Safety Rules',
    description: 'Red-flag triggers, interaction blocks, and grounding',
  },
  {
    view: 'methodology',
    href: '/app/methodology',
    label: 'Methodology & API',
    description: '6-stage architecture and server runtime limits',
  },
];

export interface PublicConfigSnapshot {
  readonly service: string;
  readonly geminiConfigured: boolean;
  readonly geminiModel: string;
  readonly liveVerificationEnabled: boolean;
  readonly testFixtureMode: boolean;
  readonly limits: {
    readonly maxInputTextLength: number;
    readonly maxLocationLength: number;
    readonly maxClarificationLength: number;
    readonly maxAttachmentMb: number;
    readonly maxAttachmentCount: number;
    readonly maxRequestBodyBytes: number;
    readonly supportedMimeTypes: readonly string[];
    readonly rateLimitMaxRequests: number;
    readonly rateLimitWindowMs: number;
  };
}

export function parseWorkspaceView(segments?: readonly string[]): WorkspaceView | null {
  if (!segments || segments.length === 0) {
    return 'overview';
  }
  if (segments.length > 1) {
    return null;
  }
  const segment = segments[0];
  if (segment === 'evidence' || segment === 'rules' || segment === 'methodology') {
    return segment;
  }
  return null;
}


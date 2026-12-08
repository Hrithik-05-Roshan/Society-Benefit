import type { ReactNode } from 'react';
import { WorkspaceProvider } from '@/features/workspace-shell';

export default function WorkspaceLayout(props: { readonly children: ReactNode }) {
  return <WorkspaceProvider>{props.children}</WorkspaceProvider>;
}


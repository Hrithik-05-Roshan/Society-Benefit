import { notFound } from 'next/navigation';
import { parseWorkspaceView, WorkspaceShell } from '@/features/workspace-shell';

export default async function WorkspaceViewPage(props: {
  readonly params: Promise<{ readonly view?: readonly string[] }>;
}) {
  const resolved = await props.params;
  const activeView = parseWorkspaceView(resolved.view);
  if (!activeView) {
    notFound();
  }
  return <WorkspaceShell activeView={activeView} />;
}


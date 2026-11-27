import { Ban, CheckSquare, Info, ShieldAlert } from 'lucide-react';
import type { ActionItem } from '@/shared/validation/triage-plan-schema';

const AUTH_BADGE: Readonly<
  Record<ActionItem['authorization'], { readonly label: string; readonly classes: string }>
> = {
  IMMEDIATE_ESCALATION: {
    label: 'Immediate Escalation',
    classes: 'border-red-700 bg-red-100 text-red-950',
  },
  REQUIRES_CONFIRMATION: {
    label: 'Human Confirmation Required',
    classes: 'border-amber-700 bg-amber-100 text-amber-950',
  },
  SAFE_INFORMATIONAL: {
    label: 'Safe Preparatory Step',
    classes: 'border-emerald-700 bg-emerald-100 text-emerald-950',
  },
  BLOCKED_UNSAFE: {
    label: 'Blocked by Safety Policy',
    classes: 'border-slate-600 bg-slate-200 text-slate-900',
  },
};

function ActionIcon(props: { readonly authorization: ActionItem['authorization'] }) {
  if (props.authorization === 'IMMEDIATE_ESCALATION') {
    return <ShieldAlert className="h-4 w-4 text-red-700" aria-hidden="true" />;
  }
  if (props.authorization === 'BLOCKED_UNSAFE') {
    return <Ban className="h-4 w-4 text-slate-700" aria-hidden="true" />;
  }
  if (props.authorization === 'REQUIRES_CONFIRMATION') {
    return <CheckSquare className="h-4 w-4 text-amber-700" aria-hidden="true" />;
  }
  return <Info className="h-4 w-4 text-blue-700" aria-hidden="true" />;
}

function ActionConfirmCheckbox(props: {
  readonly actionId: string;
  readonly checked: boolean;
  readonly onToggle: (id: string) => void;
}) {
  return (
    <label className="mt-2.5 inline-flex min-h-10 cursor-pointer items-center gap-2 text-xs font-semibold text-slate-900">
      <input
        type="checkbox"
        checked={props.checked}
        onChange={() => {
          props.onToggle(props.actionId);
        }}
        className="h-4 w-4 rounded border-slate-400 text-blue-700"
      />
      <span>I have reviewed evidence and confirm this step</span>
    </label>
  );
}

function ActionStepItem(props: {
  readonly action: ActionItem;
  readonly checked: boolean;
  readonly onToggle: (id: string) => void;
}) {
  const { action } = props;
  const badge = AUTH_BADGE[action.authorization];
  const isBlocked = action.authorization === 'BLOCKED_UNSAFE';
  return (
    <li
      className={`rounded-lg border p-3.5 text-sm ${isBlocked ? 'border-slate-300 bg-slate-100' : 'border-slate-300 bg-white'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-slate-950">
          <ActionIcon authorization={action.authorization} />
          <span>
            Step {action.priority}: {action.title}
          </span>
        </div>
        <span className={`rounded border px-2 py-0.5 text-xs font-bold ${badge.classes}`}>
          {badge.label}
        </span>
      </div>
      <p className="mt-1.5 text-slate-800">{action.guidance}</p>
      {action.blockedReason && (
        <p className="mt-2 rounded bg-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900">
          Safety Policy Block: {action.blockedReason}
        </p>
      )}
      {action.authorization === 'REQUIRES_CONFIRMATION' && (
        <ActionConfirmCheckbox
          actionId={action.id}
          checked={props.checked}
          onToggle={props.onToggle}
        />
      )}
    </li>
  );
}

export function ActionChecklistCard(props: {
  readonly actions: readonly ActionItem[];
  readonly confirmedIds: readonly string[];
  readonly onToggleConfirm: (id: string) => void;
}) {
  return (
    <ol className="space-y-3" aria-label="Prioritized recommended actions">
      {props.actions.map((action) => (
        <ActionStepItem
          key={action.id}
          action={action}
          checked={props.confirmedIds.includes(action.id)}
          onToggle={props.onToggleConfirm}
        />
      ))}
    </ol>
  );
}

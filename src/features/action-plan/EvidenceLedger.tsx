import { ExternalLink, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { safeHttpUrl } from '@/shared/utilities/safe';
import type { EvidenceRecord } from '@/shared/validation/triage-plan-schema';

function VerificationIcon(props: { readonly status: EvidenceRecord['verificationStatus'] }) {
  if (props.status === 'VERIFIED') {
    return <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />;
  }
  if (props.status === 'CONFLICTING') {
    return <ShieldAlert className="h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />;
  }
  return <ShieldQuestion className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />;
}

function formatRetrievedTimestamp(iso: string): string {
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? iso : new Date(parsed).toLocaleString();
}

function buildStableEvidenceKeys(records: readonly EvidenceRecord[]): readonly string[] {
  const seenCounts = new Map<string, number>();
  return records.map((record) => {
    const semanticBase = `${record.sourceId}::${record.claimId}::${record.claimValue}::${record.verificationStatus}`;
    const occurrence = seenCounts.get(semanticBase) ?? 0;
    seenCounts.set(semanticBase, occurrence + 1);
    return occurrence === 0 ? semanticBase : `${semanticBase}::${String(occurrence)}`;
  });
}

function EvidenceFooter(props: { readonly record: EvidenceRecord }) {
  const { record } = props;
  const safeUrl = safeHttpUrl(record.sourceUrl);
  return (
    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-xs text-slate-300">
      <span>
        Source: {record.sourceName} ({record.sourceType})
      </span>
      <div className="flex items-center gap-3">
        <span>
          Retrieved: <time dateTime={record.retrievedAt}>{formatRetrievedTimestamp(record.retrievedAt)}</time>
        </span>
        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-blue-300 underline hover:text-blue-200"
          >
            Reference
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}

function EvidenceRecordCard(props: { readonly record: EvidenceRecord }) {
  const { record } = props;
  return (
    <li className="cb-cmd-subcard p-3.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-white">
          <VerificationIcon status={record.verificationStatus} />
          <span>{record.claimValue}</span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-white">
            Status: {record.verificationStatus}
          </span>
          <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 font-medium text-slate-200">
            Freshness: {record.freshnessStatus}
          </span>
        </div>
      </div>
      <p className="mt-2 text-slate-200">{record.finding}</p>
      {record.conflicts.length > 0 && (
        <p className="mt-1.5 rounded border border-red-400/50 bg-red-950/70 px-2.5 py-1 text-xs font-semibold text-red-100">
          Conflict detected: {record.conflicts.join(' ')}
        </p>
      )}
      {record.missingEvidence.length > 0 && (
        <p className="mt-1.5 text-xs text-amber-300">
          <span className="font-semibold">Missing evidence:</span> {record.missingEvidence.join('; ')}
        </p>
      )}
      <EvidenceFooter record={record} />
    </li>
  );
}

export function EvidenceLedger(props: { readonly records: readonly EvidenceRecord[] }) {
  if (props.records.length === 0) {
    return (
      <p className="cb-cmd-subcard p-3 text-sm text-slate-300">
        No specific medication, weather, or civic rule claims matched automated verification for this input.
      </p>
    );
  }
  const keys = buildStableEvidenceKeys(props.records);
  return (
    <ul className="space-y-3" aria-label="Verification evidence records">
      {props.records.map((record, index) => (
        <EvidenceRecordCard key={keys[index]} record={record} />
      ))}
    </ul>
  );
}

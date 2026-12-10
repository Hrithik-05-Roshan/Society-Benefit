'use client';

import { ArrowUpDown, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { safeHttpUrl } from '@/shared/utilities/safe';
import type { EvidenceRecord } from '@/shared/validation/triage-plan-schema';

type SortField = 'claimValue' | 'verificationStatus' | 'freshnessStatus' | 'sourceName';
type SortDirection = 'asc' | 'desc';

function sortRecords(records: readonly EvidenceRecord[], field: SortField, direction: SortDirection): EvidenceRecord[] {
  const mult = direction === 'asc' ? 1 : -1;
  return [...records].sort((a, b) => a[field].localeCompare(b[field]) * mult);
}

function resolveStatusBadgeClass(status: EvidenceRecord['verificationStatus']): string {
  if (status === 'VERIFIED') {
    return 'status-badge status-badge--safe';
  }
  if (status === 'CONFLICTING') {
    return 'status-badge status-badge--danger';
  }
  return 'status-badge status-badge--warn';
}

function resolveAriaSort(isSorted: boolean, direction: SortDirection): 'ascending' | 'descending' | 'none' {
  if (!isSorted) {
    return 'none';
  }
  return direction === 'asc' ? 'ascending' : 'descending';
}

function SortableHeader(props: {
  readonly label: string;
  readonly field: SortField;
  readonly activeField: SortField;
  readonly direction: SortDirection;
  readonly onSort: (field: SortField) => void;
}) {
  const ariaSort = resolveAriaSort(props.activeField === props.field, props.direction);
  return (
    <th scope="col" aria-sort={ariaSort}>
      <button
        type="button"
        onClick={() => {
          props.onSort(props.field);
        }}
        className="sort-btn"
      >
        <span>{props.label}</span>
        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </th>
  );
}

function EvidenceRows(props: { readonly records: readonly EvidenceRecord[] }) {
  return (
    <tbody>
      {props.records.map((rec) => {
        const href = safeHttpUrl(rec.sourceUrl);
        return (
          <tr key={rec.claimId}>
            <th scope="row" className="font-semibold text-white">
              {rec.claimValue}
            </th>
            <td>
              <span className={resolveStatusBadgeClass(rec.verificationStatus)}>{rec.verificationStatus}</span>
            </td>
            <td className="tabular">{rec.freshnessStatus}</td>
            <td>
              <span className="text-slate-100">{rec.sourceName}</span>
              {href && (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-300 underline hover:text-blue-200"
                >
                  Source <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </td>
            <td>
              <p className="text-slate-200">{rec.finding}</p>
              {rec.missingEvidence.length > 0 && (
                <p className="mt-1 text-xs font-medium text-amber-300">Missing: {rec.missingEvidence.join('; ')}</p>
              )}
            </td>
          </tr>
        );
      })}
    </tbody>
  );
}

function filterAndSortEvidence(
  records: readonly EvidenceRecord[],
  filterQuery: string | undefined,
  field: SortField,
  direction: SortDirection,
): EvidenceRecord[] {
  const query = filterQuery?.trim().toLowerCase() ?? '';
  const filtered = query
    ? records.filter((r) =>
        `${r.claimValue} ${r.sourceName} ${r.finding} ${r.verificationStatus}`.toLowerCase().includes(query),
      )
    : records;
  return sortRecords(filtered, field, direction);
}

function EvidenceTableHead(props: {
  readonly sortField: SortField;
  readonly sortDirection: SortDirection;
  readonly onSort: (field: SortField) => void;
}) {
  return (
    <thead>
      <tr>
        <SortableHeader
          label="Claim"
          field="claimValue"
          activeField={props.sortField}
          direction={props.sortDirection}
          onSort={props.onSort}
        />
        <SortableHeader
          label="Status"
          field="verificationStatus"
          activeField={props.sortField}
          direction={props.sortDirection}
          onSort={props.onSort}
        />
        <SortableHeader
          label="Freshness"
          field="freshnessStatus"
          activeField={props.sortField}
          direction={props.sortDirection}
          onSort={props.onSort}
        />
        <SortableHeader
          label="Source"
          field="sourceName"
          activeField={props.sortField}
          direction={props.sortDirection}
          onSort={props.onSort}
        />
        <th scope="col">Finding &amp; Missing Evidence</th>
      </tr>
    </thead>
  );
}

export function EvidenceDataTable(props: {
  readonly records: readonly EvidenceRecord[];
  readonly filterQuery?: string;
}) {
  const [sortField, setSortField] = useState<SortField>('verificationStatus');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const sorted = filterAndSortEvidence(props.records, props.filterQuery, sortField, sortDirection);

  const handleSort = (field: SortField) => {
    if (field === sortField) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortField(field);
    setSortDirection('asc');
  };

  if (sorted.length === 0) {
    return (
      <p className="cb-cmd-subcard p-4 text-sm text-slate-300">
        No verification records match the current triage plan or search filter.
      </p>
    );
  }

  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <caption className="sr-only">Sortable ledger of independent verification evidence records</caption>
        <EvidenceTableHead sortField={sortField} sortDirection={sortDirection} onSort={handleSort} />
        <EvidenceRows records={sorted} />
      </table>
    </div>
  );
}

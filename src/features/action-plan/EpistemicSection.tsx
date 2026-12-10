'use client';

import { useState } from 'react';
import type { EpistemicItem } from '@/shared/validation/triage-plan-schema';

type FilterBucket = 'ALL' | EpistemicItem['bucket'];

const BUCKET_LABELS: Readonly<Record<FilterBucket, string>> = {
  ALL: 'All Provenance',
  VERIFIED_FACT: 'Verified Facts',
  USER_REPORTED: 'User-Reported',
  MODEL_INFERENCE: 'AI Inferences',
  UNKNOWN_INFORMATION: 'Missing Info',
};

const BUCKET_BADGE_CLASS: Readonly<Record<EpistemicItem['bucket'], string>> = {
  VERIFIED_FACT: 'border-emerald-700 bg-emerald-50 text-emerald-950',
  USER_REPORTED: 'border-slate-500 bg-slate-100 text-slate-900',
  MODEL_INFERENCE: 'border-blue-700 bg-blue-50 text-blue-950',
  UNKNOWN_INFORMATION: 'border-amber-700 bg-amber-50 text-amber-950',
};

function EpistemicRow(props: { readonly item: EpistemicItem }) {
  const { item } = props;
  return (
    <li className="cb-cmd-subcard p-3.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-block rounded border px-2 py-0.5 text-[11px] font-bold ${BUCKET_BADGE_CLASS[item.bucket]}`}
        >
          {BUCKET_LABELS[item.bucket]}
        </span>
        <span className="font-mono text-xs text-slate-300">{item.sourceReference}</span>
      </div>
      <p className="mt-1.5 text-slate-100">{item.statement}</p>
    </li>
  );
}

export function EpistemicSection(props: { readonly items: readonly EpistemicItem[] }) {
  const [filter, setFilter] = useState<FilterBucket>('ALL');
  const visibleItems = filter === 'ALL' ? props.items : props.items.filter((item) => item.bucket === filter);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter provenance by certainty category">
        {(Object.keys(BUCKET_LABELS) as FilterBucket[]).map((bucket) => (
          <button
            key={bucket}
            type="button"
            aria-pressed={filter === bucket}
            onClick={() => {
              setFilter(bucket);
            }}
            className={
              filter === bucket
                ? 'muse-cta-white min-h-9 px-3.5 py-1.5 text-xs'
                : 'cb-cmd-btn min-h-9 px-3.5 py-1.5 text-xs'
            }
          >
            {BUCKET_LABELS[bucket]}
          </button>
        ))}
      </div>
      {visibleItems.length === 0 ? (
        <p className="text-sm text-slate-300">No items recorded under {BUCKET_LABELS[filter]}.</p>
      ) : (
        <ul className="space-y-2">
          {visibleItems.map((item) => (
            <EpistemicRow key={item.id} item={item} />
          ))}
        </ul>
      )}
    </div>
  );
}

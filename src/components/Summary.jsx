import React from 'react';
import { sumCommitteeCounts } from '../utils/committeeStats';
import { formatCommitteeCount, formatNumber } from '../utils/format';

const STATUS = {
  online: { label: 'متصل', dot: 'bg-send' },
  connecting: { label: 'جاري الاتصال', dot: 'bg-muted animate-pulse' },
  offline: { label: 'دون اتصال', dot: 'bg-muted' },
  error: { label: 'مشكلة في المزامنة', dot: 'bg-danger' }
};

/** Totals for whatever the list is currently showing. */
export default function Summary({ committees, scope, cloudStatus, isSyncing }) {
  const { males, females, total } = sumCommitteeCounts(committees);
  const status = STATUS[cloudStatus] || STATUS.offline;

  return (
    <header className="safe-top">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="flex min-h-14 items-center justify-between gap-3">
          <h1 className="text-lg font-bold">سجل اللجان</h1>
          <p role="status" className="flex items-center gap-2 text-sm text-muted">
            <span className={`h-2 w-2 rounded-full ${status.dot}`} />
            {isSyncing ? 'جاري الحفظ' : status.label}
          </p>
        </div>
        <div className="pb-2 pt-1">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-display text-4xl font-bold leading-tight">{formatNumber(total)}</span>
            <span className="text-lg">كلب معقم ومحصن</span>
          </p>
          <p className="mt-1 flex flex-wrap gap-x-4 text-[15px]">
            <span className="text-muted">{scope ? `${scope}: ` : 'في '}{formatCommitteeCount(committees.length)}</span>
            {males + females > 0 && (
              <>
                <span className="text-male">ذكور {formatNumber(males)}</span>
                <span className="text-female">إناث {formatNumber(females)}</span>
              </>
            )}
          </p>
        </div>
      </div>
    </header>
  );
}

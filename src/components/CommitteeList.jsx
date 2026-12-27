import React from 'react';
import {
  getCommitteePlace,
  groupCommitteesByPeriod,
  inferCommitteeCity
} from '../utils/committeeCatalog';
import { getCommitteeCounts, sumCommitteeCounts } from '../utils/committeeStats';
import { formatCommitteeCount, formatDate, formatNumber } from '../utils/format';

// Photos stay on the committee's page because not every committee has them.
function CommitteeRow({ committee, city, onOpen }) {
  const { total } = getCommitteeCounts(committee);

  return (
    <li className="border-b border-line last:border-b-0">
      <button type="button" onClick={() => onOpen(committee)} className="block w-full px-4 py-3.5 text-start active:bg-sunken lg:hover:bg-sunken">
        <span className="line-clamp-2 break-words text-[17px] font-bold leading-snug">{getCommitteePlace(committee)}</span>
        <span className="mt-1 flex items-end justify-between gap-4 text-[15px] leading-relaxed">
          <span className="min-w-0 text-muted">{committee.type && <><bdi>{committee.type}</bdi>، </>}{city && `${city}، `}{formatDate(committee.date)}</span>
          <span className="shrink-0 font-bold text-primary">{formatNumber(total)} كلب</span>
        </span>
      </button>
    </li>
  );
}

export default function CommitteeList({ committees, sortOrder, showCity, onOpen }) {
  return (
    <div className="space-y-8">
      {groupCommitteesByPeriod(committees, sortOrder).map(({ period, committees: items }) => (
        <section key={period}>
          {/* Sticks under the 72px search bar so the period stays in view. */}
          <div className="sticky top-[72px] z-10 bg-page pb-2">
            <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-x-3 rounded-2xl bg-band px-4 py-2">
              <h2 className="text-xl font-bold">{period ? `فترة ${period}` : 'بدون فترة'}</h2>
              <p className="text-[15px] font-medium">
                {formatCommitteeCount(items.length)}، {formatNumber(sumCommitteeCounts(items).total)} كلب
              </p>
            </div>
          </div>
          <ul className="committee-list panel">
            {items.map(committee => (
              <CommitteeRow key={committee.id} committee={committee} city={showCity ? inferCommitteeCity(committee) : ''} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

import React from 'react';
import { FileText } from 'lucide-react';
import { PERIOD_MONTHS, getCommitteeCities, getCommitteeYear, inferCommitteeCity, normalizeArabic } from '../utils/committeeCatalog';
import { sumCommitteeCounts } from '../utils/committeeStats';
import { formatCommitteeCount, formatNumber } from '../utils/format';
import { YearTabs } from './Filters';

/** One measure (dogs) per chart; every bar shows its value and opens its list. */
function BarList({ title, rows }) {
  const largest = Math.max(1, ...rows.map(row => row.dogs));
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      <ul className="panel p-2">
        {rows.map(row => (
          <li key={row.label}>
            <button type="button" disabled={row.count === 0} onClick={row.onOpen} className="grid min-h-12 w-full grid-cols-[5.5rem_1fr] items-center gap-3 rounded-xl px-2 py-1.5 text-start enabled:active:bg-sunken lg:enabled:hover:bg-sunken">
              <span className={`break-words text-[15px] leading-tight ${row.count > 0 ? 'font-bold' : 'text-muted'}`}>{row.label}</span>
              {row.count > 0 ? (
                <span className="min-w-0">
                  <span className="flex justify-between gap-2 text-[15px]">
                    <span className="font-bold">{formatNumber(row.dogs)} كلب</span>
                    <span className="text-muted">{formatCommitteeCount(row.count)}</span>
                  </span>
                  <span aria-hidden="true" className="mt-1 block h-2 rounded-e bg-primary" style={{ width: `${row.dogs / largest * 100}%` }} />
                </span>
              ) : <span className="text-[15px] text-muted">لا توجد لجان</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const Figure = ({ label, value, dot }) => (
  <div className="p-4">
    <dt className="flex items-center gap-2 text-[15px] text-muted">
      {dot && <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />}{label}
    </dt>
    <dd className="font-display text-2xl font-bold">{value}</dd>
  </div>
);

export default function StatsPage({ committees, years, year, onYear, onOpen, onReport }) {
  const shown = year === 'all' ? committees : committees.filter(committee => getCommitteeYear(committee) === year);
  const { males, females, total } = sumCommitteeCounts(shown);
  const range = year !== 'all' ? `سنة ${year}`
    : years.length > 1 ? `من ${years.at(-1)} إلى ${years[0]}` : years.length === 1 ? `سنة ${years[0]}` : '';
  const makeRow = (label, items, filter) => ({
    label,
    count: items.length,
    dogs: sumCommitteeCounts(items).total,
    onOpen: () => onOpen(filter)
  });

  const timeRows = year === 'all'
    ? years.map(item => makeRow(item, committees.filter(committee => getCommitteeYear(committee) === item), { year: item }))
    : PERIOD_MONTHS.map(month => {
      const period = `${month} ${year}`;
      return makeRow(month, shown.filter(committee => committee.monthYear === period), { year, period });
    });
  const cityRows = getCommitteeCities(shown)
    .map(({ key, city }) => makeRow(city, shown.filter(committee => normalizeArabic(inferCommitteeCity(committee)) === key), { year, city: key }))
    .sort((first, second) => second.dogs - first.dogs);

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6">
      <header className="safe-top">
        <h1 className="flex min-h-14 items-center text-lg font-bold">الإحصائيات</h1>
        <div className="flex"><YearTabs years={years} selected={year} onSelect={onYear} /></div>
      </header>

      {shown.length === 0 ? <p className="py-16 text-center text-muted">لا توجد لجان مسجلة في هذه الفترة.</p> : (
        <div className="space-y-7 py-5">
          <section className="panel">
            <div className="border-b border-line p-4">
              <h2 className="text-[15px] font-medium text-muted">{year === 'all' ? 'كل السنين' : `سنة ${year}`}</h2>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-4xl font-bold leading-tight">{formatNumber(total)}</span>
                <span className="text-lg">كلب معقم ومحصن</span>
              </p>
            </div>
            <dl className="grid grid-cols-2">
              <Figure label="ذكور" value={formatNumber(males)} dot="bg-male" />
              <Figure label="إناث" value={formatNumber(females)} dot="bg-female" />
              <Figure label="عدد اللجان" value={formatNumber(shown.length)} />
              <Figure label="متوسط الكلاب في اللجنة" value={formatNumber(Math.round(total / shown.length * 10) / 10)} />
            </dl>
          </section>
          <button type="button" onClick={() => onReport({ committees: shown, title: `تقرير حملات التعقيم ${range}`.trim() })} className="btn btn-primary w-full">
            <FileText className="h-5 w-5" />تقرير PDF بالأماكن والأعداد
          </button>
          <BarList title={year === 'all' ? 'حسب السنة' : `شهور ${year}`} rows={timeRows} />
          <BarList title="حسب المدينة" rows={cityRows} />
        </div>
      )}
    </div>
  );
}

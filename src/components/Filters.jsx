import React, { useState } from 'react';
import { ArrowDownUp, CalendarDays, Search, X } from 'lucide-react';
import { PERIOD_MONTHS } from '../utils/committeeCatalog';
import { formatCommitteeCount, formatNumber } from '../utils/format';
import Overlay, { SheetHeader } from './Overlay';

export function SearchBar({ query, onQuery }) {
  return (
    <div className="sticky top-0 z-20 bg-page py-3">
      <div className="relative">
        <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input
          type="search"
          enterKeyHint="search"
          aria-label="ابحث في اللجان"
          placeholder="مكان، طبيب، أو تاريخ مثل 23/12"
          value={query}
          onChange={event => onQuery(event.target.value)}
          onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}
          className="field pe-12 ps-11"
        />
        {query && (
          <button type="button" onClick={() => onQuery('')} aria-label="مسح البحث" className="icon-btn absolute end-0 top-0 text-muted">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function YearTabs({ years, selected, onSelect }) {
  return (
    <div role="group" aria-label="السنة" className="flex flex-1 rounded-xl bg-sunken p-1">
      {['all', ...years].map(year => (
        <button
          type="button"
          key={year}
          aria-pressed={selected === year}
          onClick={() => onSelect(year)}
          className={`min-h-11 flex-1 whitespace-nowrap rounded-lg px-2.5 text-[15px] ${selected === year ? 'bg-primary font-bold text-onprimary' : 'font-medium'}`}
        >
          {year === 'all' ? 'الكل' : year}
        </button>
      ))}
    </div>
  );
}

/** Every month of every recorded year, so a period is one tap away. */
export function PeriodPicker({ years, counts, year, selected, onSelect }) {
  const [open, setOpen] = useState(false);
  const active = selected !== 'all';
  const choose = period => {
    onSelect(period);
    setOpen(false);
  };
  const shownYears = year === 'all' ? years : [year, ...years.filter(item => item !== year)];

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={`btn min-h-[52px] px-3.5 text-[15px] ${active ? 'btn-primary' : 'border border-line bg-surface'}`}>
        <CalendarDays className="h-5 w-5" />
        {active ? selected : 'اختر الشهر'}
      </button>

      {open && (
        <Overlay variant="sheet" label="اختر فترة الحملة" onClose={() => setOpen(false)}>
          <SheetHeader title="اختر فترة الحملة" onClose={() => setOpen(false)} />
          <div className="safe-bottom space-y-6 px-5 pt-2">
            <button type="button" aria-pressed={!active} onClick={() => choose('all')} className="chip w-full justify-center">كل الشهور</button>
            {shownYears.map(item => (
              <section key={item}>
                <h3 className="mb-2 text-lg font-bold">{item}</h3>
                <div className="grid grid-cols-3 gap-2">
                  {PERIOD_MONTHS.map(month => {
                    const period = `${month} ${item}`;
                    const count = counts.get(period) || 0;
                    return (
                      <button
                        type="button"
                        key={month}
                        disabled={count === 0}
                        aria-pressed={selected === period}
                        aria-label={count > 0 ? `${period}، ${formatCommitteeCount(count)}` : `${period}، لا توجد لجان`}
                        onClick={() => choose(period)}
                        className={`min-h-14 rounded-xl px-1 py-1.5 leading-tight ${
                          selected === period ? 'bg-primary text-onprimary' : count > 0 ? 'bg-band text-ink' : 'text-muted opacity-60'
                        }`}
                      >
                        <span className={`block ${count > 0 ? 'font-bold' : ''}`}>{month}</span>
                        {count > 0 && <span className="block text-sm">{formatCommitteeCount(count)}</span>}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </Overlay>
      )}
    </>
  );
}

export function CityChips({ cities, selected, onSelect }) {
  if (cities.length < 2) return null;
  return (
    <div role="group" aria-label="المدينة" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
      <button type="button" aria-pressed={selected === 'all'} onClick={() => onSelect('all')} className="chip">كل المدن</button>
      {cities.map(({ key, city }) => (
        <button type="button" key={key} aria-pressed={selected === key} onClick={() => onSelect(selected === key ? 'all' : key)} className="chip">{city}</button>
      ))}
    </div>
  );
}

export function ResultBar({ count, isFiltered, onClear, sortOrder, onSortOrder }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 text-[15px]">
      <button type="button" onClick={() => onSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')} className="flex min-h-11 items-center gap-1.5 font-medium text-muted">
        <ArrowDownUp className="h-4 w-4" />
        {sortOrder === 'desc' ? 'الأحدث أولًا' : 'الأقدم أولًا'}
      </button>
      {isFiltered && (
        <button type="button" onClick={onClear} className="flex min-h-11 items-center gap-1.5 font-bold text-primary">
          <X className="h-4 w-4" />إلغاء التصفية<span className="sr-only"> ({formatNumber(count)} نتيجة)</span>
        </button>
      )}
    </div>
  );
}

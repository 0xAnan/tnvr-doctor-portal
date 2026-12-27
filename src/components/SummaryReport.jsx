import React from 'react';
import '@fontsource-variable/cairo/index.css';
import { summarizeCommittees } from '../utils/committeeSummary';
import { formatDate, todayIso } from '../utils/format';

const ByType = ({ types, measure }) => types.map(item => (
  <small key={item.type}><bdi>{item.type}</bdi>: {item[measure]}</small>
));

/** One place per line. Pages may break after any line, so tables never jump to a new page. */
function CityTable({ city, year }) {
  const name = [city.city, year].filter(Boolean).join(' ');
  return (
    <div className="summary-city">
      <div className="summary-city-heading">
        <h3>{name}</h3>
        <p><span>عدد الكلاب</span><b>{city.total}</b><ByType types={city.types} measure="total" /></p>
        <p><span>عدد الحملات</span><b>{city.campaigns}</b><ByType types={city.types} measure="campaigns" /></p>
      </div>
      <div className="summary-row summary-head" data-continued={`الأماكن: ${name} (تابع)`}>
        <span>م</span><span>الأماكن</span><span>الحملات</span><span>الكلاب</span>
      </div>
      {city.places.map((item, index) => (
        <div className="summary-row" data-report-block key={item.place}>
          <span>{index + 1}</span><span data-report-flow>{item.place}</span><span>{item.campaigns}</span><b>{item.total}</b>
        </div>
      ))}
    </div>
  );
}

/** The yearly register: dogs, places and number of campaigns for each city. */
export default function SummaryReport({ committees, title }) {
  const { males, females, total, campaigns, types, years } = summarizeCommittees(committees);

  return (
    <article className="committee-report" dir="rtl" lang="ar">
      <div className="report-details-document">
        <header className="report-heading" data-report-block>
          <h1>{title}</h1>
          <p>صدر في {formatDate(todayIso())}</p>
        </header>

        <div className="report-counts" data-report-block>
          <div><span>إجمالي الكلاب</span><strong>{total}</strong><ByType types={types} measure="total" /></div>
          <div><span>عدد الحملات</span><strong>{campaigns}</strong><ByType types={types} measure="campaigns" /></div>
          <div><span>الذكور</span><strong>{males}</strong></div>
          <div><span>الإناث</span><strong>{females}</strong></div>
        </div>

        {years.map(item => (
          <section className="report-section" key={item.year}>
            {(years.length > 1 || item.cities.length > 1) && (
              <h2 className="summary-year">
                {item.year ? `سنة ${item.year}` : 'بدون سنة مسجلة'}
                <span>إجمالي الكلاب {item.total}، عدد الحملات {item.campaigns}</span>
              </h2>
            )}
            {item.cities.map(city => <CityTable city={city} year={item.year} key={city.city} />)}
          </section>
        ))}
      </div>
    </article>
  );
}

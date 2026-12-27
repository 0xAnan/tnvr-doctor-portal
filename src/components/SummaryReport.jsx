import React from 'react';
import '@fontsource-variable/cairo/index.css';
import { splitPlacesIntoRows, summarizeCommittees } from '../utils/committeeSummary';
import { formatDate, todayIso } from '../utils/format';

const ByType = ({ types, measure }) => types.map(item => (
  <small key={item.type}><bdi>{item.type}</bdi>: {item[measure]}</small>
));

function CityRows({ city, year }) {
  return splitPlacesIntoRows(city.places).map((places, index) => (
    <div className="summary-row" data-report-block key={index}>
      <div><strong>{city.city}</strong><small>{year}{index > 0 && ' (تابع)'}</small></div>
      <div>{index === 0 && <><b>{city.total}</b><ByType types={city.types} measure="total" /></>}</div>
      <ul>
        {places.map(({ place, total }) => <li key={place}><span>{place}</span><bdi>({total})</bdi></li>)}
      </ul>
      <div>{index === 0 && <><b>{city.campaigns}</b><ByType types={city.types} measure="campaigns" /></>}</div>
    </div>
  ));
}

/** The yearly register: dogs, places and number of campaigns for each city. */
export default function SummaryReport({ committees, title }) {
  const { males, females, total, campaigns, types, years } = summarizeCommittees(committees);

  return (
    <article className="committee-report" dir="rtl" lang="ar">
      <div className="report-details-document">
        <header className="report-heading" data-report-block>
          <p className="report-eyebrow">منظومة متابعة اللجان الميدانية</p>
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
            <h2>{item.year ? `سنة ${item.year}` : 'بدون سنة مسجلة'}</h2>
            <div className="summary-table">
              <div className="summary-row summary-head">
                <div>المدينة</div><div>عدد الكلاب</div><div>الأماكن (عدد الكلاب)</div><div>عدد الحملات</div>
              </div>
              {item.cities.map(city => <CityRows city={city} year={item.year} key={city.city} />)}
              {item.cities.length > 1 && (
                <div className="summary-row summary-total" data-report-block>
                  <div>الإجمالي</div><div><b>{item.total}</b><ByType types={item.types} measure="total" /></div><div /><div><b>{item.campaigns}</b><ByType types={item.types} measure="campaigns" /></div>
                </div>
              )}
            </div>
          </section>
        ))}
        <footer className="report-footer" data-report-block>منظومة متابعة اللجان الميدانية وتعقيم الكلاب الضالة</footer>
      </div>
    </article>
  );
}

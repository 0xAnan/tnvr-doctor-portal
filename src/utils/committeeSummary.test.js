import test from 'node:test';
import assert from 'node:assert/strict';
import { splitPlacesIntoRows, summarizeCommittees } from './committeeSummary.js';

const committee = (city, location, date, malesCount, femalesCount) => ({
  city, location, date, malesCount, femalesCount, title: `${city} - ${location}`
});

test('Summary groups by year then city, and merges repeated places', () => {
  const { years, ...totals } = summarizeCommittees([
    committee('المستقبل', 'منطقة T', '2026-03-01', 1, 2),
    committee('الشروق', 'الحي السابع', '2026-02-01', 5, 5),
    committee('الشروق', 'الحى السابع', '2026-05-01', 2, 3),
    committee('الشروق', 'حي النادي', '2025-05-01', 4, 0)
  ]);
  assert.deepEqual(totals, { males: 12, females: 10, total: 22, campaigns: 4, types: [] });
  assert.deepEqual(years.map(item => [item.year, item.total, item.campaigns]), [['2025', 4, 1], ['2026', 18, 3]]);
  assert.deepEqual(years[1].cities.map(item => [item.city, item.total, item.campaigns]), [['الشروق', 15, 2], ['المستقبل', 3, 1]]);
  assert.deepEqual(years[1].cities[0].places, [{ place: 'الحي السابع', males: 7, females: 8, total: 15, campaigns: 2 }]);
});

test('Dogs and campaigns are split by type, and untyped records stay visible', () => {
  const { types } = summarizeCommittees([
    { ...committee('الشروق', 'أ', '2025-01-01', 2, 3), type: 'TNR' },
    { ...committee('الشروق', 'ب', '2025-01-02', 4, 0), type: 'جهاز' },
    { ...committee('الشروق', 'ج', '2025-01-03', 1, 0), type: 'جهاز' },
    committee('الشروق', 'د', '2025-01-04', 7, 0)
  ]);
  assert.deepEqual(types, [
    { type: 'TNR', total: 5, campaigns: 1 },
    { type: 'جهاز', total: 5, campaigns: 2 },
    { type: 'غير محدد', total: 7, campaigns: 1 }
  ]);
});

test('Records without a year or place are still counted, last', () => {
  const { years } = summarizeCommittees([
    { title: '', count: 3 },
    committee('الشروق', 'حي النادي', '2025-05-01', 4, 0)
  ]);
  assert.deepEqual(years.map(item => item.year), ['2025', '']);
  assert.equal(years[1].cities[0].places[0].place, 'مكان غير مسجل');
  assert.equal(years[1].total, 3);
});

test('Splitting long place lists into rows drops nothing', () => {
  const places = Array.from({ length: 40 }, (_, index) => ({ place: index % 3 ? `مكان ${index}` : 'ط'.repeat(400) }));
  const rows = splitPlacesIntoRows(places);
  assert.deepEqual(rows.flat(), places);
  assert.ok(rows.every(row => row.length > 0 && row.length <= 30));
  assert.ok(rows.every(row => row.length === 1 || row.reduce((sum, item) => sum + item.place.length, 0) <= 900));
});

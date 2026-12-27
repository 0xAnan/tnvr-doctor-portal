import { getCommitteePlace, getCommitteeYear, inferCommitteeCity, normalizeArabic } from './committeeCatalog.js';
import { COMMITTEE_TYPES, sumCommitteeCounts } from './committeeStats.js';

// A table row must fit on one PDF page, so long place lists continue in extra rows.
const MAX_ROW_PLACES = 30;
const MAX_ROW_CHARACTERS = 900;

function groupBy(items, getLabel) {
  const groups = new Map();
  items.forEach(item => {
    const label = getLabel(item);
    const key = normalizeArabic(label);
    if (!groups.has(key)) groups.set(key, { label, committees: [] });
    groups.get(key).committees.push(item);
  });
  return [...groups.values()];
}

const measure = committees => ({ ...sumCommitteeCounts(committees), campaigns: committees.length });

/** Totals per type, or nothing when no committee here has a type yet. */
function measureTypes(committees) {
  if (!committees.some(item => COMMITTEE_TYPES.includes(item.type))) return [];
  return [
    ...COMMITTEE_TYPES.map(type => [type, committees.filter(item => item.type === type)]),
    ['غير محدد', committees.filter(item => !COMMITTEE_TYPES.includes(item.type))]
  ].filter(([, items]) => items.length > 0)
    .map(([type, items]) => ({ type, total: sumCommitteeCounts(items).total, campaigns: items.length }));
}

/** Years in order, each split into cities, each listing its places once. */
export function summarizeCommittees(committees) {
  const byDate = [...committees].sort((first, second) => String(first.date || '').localeCompare(String(second.date || '')));
  const years = groupBy(byDate, getCommitteeYear)
    .sort((first, second) => (first.label || '9999').localeCompare(second.label || '9999'))
    .map(({ label, committees: yearItems }) => ({
      year: label,
      ...measure(yearItems),
      types: measureTypes(yearItems),
      cities: groupBy(yearItems, inferCommitteeCity)
        .map(({ label: city, committees: cityItems }) => ({
          city,
          ...measure(cityItems),
          types: measureTypes(cityItems),
          places: groupBy(cityItems, item => getCommitteePlace(item) || 'مكان غير مسجل')
            .map(({ label: place, committees: placeItems }) => ({ place, ...measure(placeItems) }))
        }))
        .sort((first, second) => second.total - first.total)
    }));
  return { ...measure(committees), types: measureTypes(committees), years };
}

export function splitPlacesIntoRows(places) {
  const rows = [[]];
  let characters = 0;
  places.forEach(item => {
    const row = rows.at(-1);
    if (row.length > 0 && (row.length === MAX_ROW_PLACES || characters + item.place.length > MAX_ROW_CHARACTERS)) {
      rows.push([item]);
      characters = item.place.length;
    } else {
      row.push(item);
      characters += item.place.length;
    }
  });
  return rows;
}

// Latin digits match what users type and what the PDF report prints.
const LOCALE = 'ar-EG-u-nu-latn';
const numberFormat = new Intl.NumberFormat(LOCALE);
const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
const plural = new Intl.PluralRules('ar');

export const formatNumber = value => numberFormat.format(value);

function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  return match && new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function formatDate(value) {
  const date = parseDate(value);
  return date ? dateFormat.format(date) : value || 'بدون تاريخ';
}

function countLabel(count, { one, two, few, other }) {
  const form = plural.select(count);
  if (form === 'one') return one;
  if (form === 'two') return two;
  return `${formatNumber(count)} ${form === 'few' ? few : other}`;
}

export const formatCommitteeCount = count => countLabel(count, {
  one: 'لجنة واحدة', two: 'لجنتين', few: 'لجان', other: 'لجنة'
});

export const formatPhotoCount = count => countLabel(count, {
  one: 'صورة واحدة', two: 'صورتان', few: 'صور', other: 'صورة'
});

export function todayIso() {
  const now = new Date();
  const pad = value => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

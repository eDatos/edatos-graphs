import moment from 'moment';
import 'moment/locale/es';
import 'moment/locale/ca';
import { dateParsersPatterns, ISO_WEEK_DATA_FORMAT } from '../../constants';

export const parseObject = (data) => {
  return data instanceof Date ? data.toJSON() : data;
};

export const parseObjectToValue = (data) => {
  return data instanceof Date ? data.getTime() : data;
};

export const formatNumber = (data, patternFormat, locale, decimals) => {
  return format(data, patternFormat, locale, 'number', decimals);
};

// Intl.NumberFormat only accepts 0 to 20 fraction digits, anything outside that
// range throws and would break the render (the decimals input does not prevent
// typing -1).
const MAX_FRACTION_DIGITS = 20;

// The number of decimals is fixed (minimum === maximum) so every label reads the
// same width. When it is not given, charts keep the previous behaviour: `compact`
// rounds to 2 significant digits by default, so the number of decimals changes
// from one label to the next (1,2 mil / 12 mil / 123 mil) and is pinned to one
// decimal; the other notations are left to the Intl defaults.
const fractionDigits = (notation, decimals) => {
  const digits = Number(decimals ?? NaN);
  if (!Number.isFinite(digits)) {
    return notation === 'compact'
      ? { minimumFractionDigits: 1, maximumFractionDigits: 1 }
      : {};
  }
  const clamped = Math.min(
    Math.max(Math.trunc(digits), 0),
    MAX_FRACTION_DIGITS
  );
  return { minimumFractionDigits: clamped, maximumFractionDigits: clamped };
};

export const format = (data, patternFormat, locale, type, decimals) => {
  if (patternFormat === 'original') {
    return parseObject(data);
  }
  if (type === undefined) {
    type = data instanceof Date ? 'date' : '';
  }
  switch (type) {
    case 'date':
      return moment(data)
        .locale(locale)
        .format(dateParsersPatterns[patternFormat]);
    case 'number':
      const notation = patternFormat ?? 'standard';
      return new Intl.NumberFormat(locale, {
        notation: notation,
        useGrouping: true,
        ...fractionDigits(notation, decimals),
      }).format(data);
    default:
      return data;
  }
};

// A ${column} reference in the title; the column name is captured without the
// surrounding spaces
const TITLE_VARIABLE = /\$\{\s*([^}]+?)\s*\}/g;

// moment pattern for each date format of a column that is not already one.
// YYYY-MMM is ours (%Y-M%m, as in 2025-M01), and an ISO week belongs to its ISO
// year, which is not always the year of its Monday (2026-W01 starts on
// 2025-12-29)
const TITLE_DATE_PATTERNS = {
  'DD Month YYYY': 'DD MMMM YYYY',
  'YYYY-MM-DDTHH:mm:ss': 'YYYY-MM-DD[T]HH:mm:ss',
  'YYYY-MMM': 'YYYY-[M]MM',
  [ISO_WEEK_DATA_FORMAT]: dateParsersPatterns.isoweek,
};

// Writes a date of the title as its column writes it. The parser reads dates in
// local time, so they are written in local time too: in UTC (toJSON) each
// viewer of a widget would see the day of their own time zone
const formatTitleDate = (date, dataType, locale) => {
  const dateFormat = dataType?.dateFormat;
  const pattern = TITLE_DATE_PATTERNS[dateFormat] ?? dateFormat ?? 'YYYY-MM-DD';
  const localDate = moment(date);
  if (locale) {
    localDate.locale(locale);
  }
  return localDate.format(pattern);
};

// Replaces each ${column} of the title with the value of that column in the
// last row, or keeps it if there is no such value
export const parseTitle = (title, datachart, dataTypes, locale) => {
  if (!title) {
    return title;
  }
  const lastRow = datachart?.[datachart.length - 1];
  return title.replace(TITLE_VARIABLE, (match, columnName) => {
    const value = lastRow?.[columnName];
    if (value === undefined) {
      return match;
    }
    return value instanceof Date
      ? formatTitleDate(value, dataTypes?.[columnName], locale)
      : parseObject(value);
  });
};

// Columns referenced by the ${column} variables of the title, without repeats
export const titleColumns = (title) => {
  if (!title) {
    return [];
  }
  return [
    ...new Set(Array.from(title.matchAll(TITLE_VARIABLE), (match) => match[1])),
  ];
};

export const diff = (a, b, type) => {
  switch (type) {
    case 'date':
      return moment(a).diff(b);
    case 'string':
      return a.localeCompare(b);
    default:
      return a - b;
  }
};

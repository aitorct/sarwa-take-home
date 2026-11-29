// Formatting cases with their expected output, shared by the unit tests and the on-device check,
// which compares the same table on Hermes in each supported locale. Expected values use plain
// spaces; outputs are compared after normalizing no-break spaces.
import { formatDateTime, formatTime } from '../dates';
import {
  formatChange,
  formatCompactCurrency,
  formatCompactNumber,
  formatNumber,
  formatPercent,
  formatPrice,
  type Tone,
} from '../numbers';

export type FormatCase = {
  name: string;
  run: () => string;
  /** The output on Node, which the unit tests compare. */
  expected: string;
  /** Other outputs a platform's own Intl gives, which the on-device check also accepts. */
  alsoAccepted?: string[];
  tone?: Tone;
};

/** Normalizes the no-break spaces locales put around currency symbols, percent signs and times. */
export function normalizeSpaces(text: string): string {
  return text.replace(/[  ]/g, ' ');
}

const US = { locale: 'en-US' } as const;
const ES = { locale: 'es-ES' } as const;
const AR = { locale: 'ar-AE-u-nu-latn' } as const;
// The direction controls ar-AE's values carry (record 0014): a left-to-right isolate around each
// price, change, percentage and figure.
const LRI = '\u2066';
const PDI = '\u2069';
// 2026-11-26 14:31 UTC.
const TIMESTAMP = Date.UTC(2026, 10, 26, 14, 31);
// Just after midnight and just after noon, where 12- and 24-hour clocks differ most.
const AFTER_MIDNIGHT = Date.UTC(2026, 10, 26, 0, 5);
const AFTER_NOON = Date.UTC(2026, 10, 26, 12, 31);
const UTC = { timeZone: 'UTC' };

function signedCase(
  name: string,
  result: () => { text: string; tone: Tone },
  expected: string,
  tone: Tone,
): FormatCase {
  return { name, run: () => result().text, expected, tone };
}

export const FORMAT_CASES: FormatCase[] = [
  // Prices at the asset's precision.
  { name: 'price', run: () => formatPrice('189.23', { ...US, precision: 2 }), expected: '$189.23' },
  {
    name: 'price keeps trailing zeros',
    run: () => formatPrice('189.20', { ...US, precision: 2 }),
    expected: '$189.20',
  },
  {
    name: 'sub-dollar price at 4 decimals',
    run: () => formatPrice('0.4567', { ...US, precision: 4 }),
    expected: '$0.4567',
  },
  {
    name: 'price with grouping',
    run: () => formatPrice('1234567.89', { ...US, precision: 2 }),
    expected: '$1,234,567.89',
  },
  {
    name: 'price, Spain',
    run: () => formatPrice('189.23', { ...ES, precision: 2 }),
    expected: '189,23 US$',
  },
  {
    name: 'four digits group in Spain only from five',
    run: () => formatPrice('9999.99', { ...ES, precision: 2 }),
    expected: '9999,99 US$',
  },
  {
    name: 'five digits, Spain',
    run: () => formatPrice('10000.01', { ...ES, precision: 2 }),
    expected: '10.000,01 US$',
  },

  // Changes, with the tone taken from the rounded, displayed value.
  signedCase('rise', () => formatChange('2.31', { ...US, precision: 2 }), '+$2.31', 'up'),
  signedCase('fall', () => formatChange('-2.31', { ...US, precision: 2 }), '\u2212$2.31', 'down'),
  signedCase('no change', () => formatChange('0.00', { ...US, precision: 2 }), '$0.00', 'neutral'),
  signedCase(
    'a tiny fall rounds to neutral',
    () => formatChange('-0.001', { ...US, precision: 2 }),
    '$0.00',
    'neutral',
  ),
  signedCase('rise, Spain', () => formatChange('2.31', { ...ES, precision: 2 }), '+2,31 US$', 'up'),

  // Percentages from ratios, rounded exactly.
  signedCase('percent rise', () => formatPercent('0.0125', US), '+1.25%', 'up'),
  signedCase('percent fall', () => formatPercent('-0.0125', US), '\u22121.25%', 'down'),
  signedCase(
    'a 5 at the rounding digit rounds up',
    () => formatPercent('0.01005', US),
    '+1.01%',
    'up',
  ),
  signedCase(
    'a tiny negative percent is neutral',
    () => formatPercent('-0.00001', US),
    '0.00%',
    'neutral',
  ),
  signedCase('zero percent', () => formatPercent('0', US), '0.00%', 'neutral'),
  signedCase('percent, Spain', () => formatPercent('0.0125', ES), '+1,25 %', 'up'),

  // Market caps and volume.
  {
    name: 'market cap in trillions',
    run: () => formatCompactCurrency('2950000000000', US),
    expected: '$2.95T',
  },
  {
    name: 'market cap in billions',
    run: () => formatCompactCurrency('350000000000', US),
    expected: '$350B',
  },
  {
    name: 'market cap, Spain',
    run: () => formatCompactCurrency('2950000000000', ES),
    expected: '2,95 B US$',
  },
  {
    name: 'market cap in billions, Spain',
    run: () => formatCompactCurrency('350000000000', ES),
    expected: '350 mil M US$',
  },
  { name: 'volume', run: () => formatCompactNumber(48213900, US), expected: '48.2M' },
  { name: 'volume, Spain', run: () => formatCompactNumber(48213900, ES), expected: '48,2 M' },

  // Plain numbers, such as an age in seconds.
  {
    name: 'seconds',
    run: () => formatNumber(1234.56, { ...US, fractionDigits: 1 }),
    expected: '1,234.6',
  },
  {
    name: 'seconds, Spain',
    run: () => formatNumber(2.25, { ...ES, fractionDigits: 1 }),
    expected: '2,3',
  },

  // Times, in both clock settings.
  {
    name: 'time, 12-hour',
    run: () => formatTime(TIMESTAMP, { ...US, ...UTC, hour12: true }),
    expected: '2:31 PM',
  },
  {
    name: 'time, 24-hour',
    run: () => formatTime(TIMESTAMP, { ...US, ...UTC, hour12: false }),
    expected: '14:31',
  },
  {
    name: 'time, Spain, 12-hour',
    run: () => formatTime(TIMESTAMP, { ...ES, ...UTC, hour12: true }),
    expected: '2:31 p. m.',
  },
  {
    name: 'time, Spain, 24-hour',
    run: () => formatTime(TIMESTAMP, { ...ES, ...UTC, hour12: false }),
    expected: '14:31',
  },
  {
    name: 'time after midnight, 12-hour',
    run: () => formatTime(AFTER_MIDNIGHT, { ...US, ...UTC, hour12: true }),
    expected: '12:05 AM',
  },
  {
    name: 'time after midnight, 24-hour',
    run: () => formatTime(AFTER_MIDNIGHT, { ...US, ...UTC, hour12: false }),
    expected: '00:05',
  },
  {
    name: 'time after midnight, Spain, 24-hour',
    run: () => formatTime(AFTER_MIDNIGHT, { ...ES, ...UTC, hour12: false }),
    expected: '0:05',
  },
  {
    name: 'time after noon, Spain, 12-hour',
    run: () => formatTime(AFTER_NOON, { ...ES, ...UTC, hour12: true }),
    expected: '12:31 p. m.',
  },
  {
    name: 'date and time',
    run: () => formatDateTime(TIMESTAMP, { ...US, ...UTC, hour12: true }),
    expected: 'Nov 26, 2:31 PM',
    // Dates use each platform's own DateTimeFormat, and iOS words this pattern with "at".
    alsoAccepted: ['Nov 26 at 2:31 PM'],
  },
  {
    name: 'date and time, Spain',
    run: () => formatDateTime(TIMESTAMP, { ...ES, ...UTC, hour12: false }),
    expected: '26 nov, 14:31',
  },

  // Arabic, as ar-AE with Western digits: the currency after the number, values as
  // left-to-right blocks, and compact amounts in Arabic order with only "US$" isolated.
  {
    name: 'price, Arabic',
    run: () => formatPrice('189.23', { ...AR, precision: 2 }),
    expected: `${LRI}189.23 US$${PDI}`,
  },
  {
    name: 'price with grouping, Arabic',
    run: () => formatPrice('1234.5', { ...AR, precision: 2 }),
    expected: `${LRI}1,234.50 US$${PDI}`,
  },
  signedCase(
    'rise, Arabic',
    () => formatChange('2.31', { ...AR, precision: 2 }),
    `${LRI}+2.31 US$${PDI}`,
    'up',
  ),
  signedCase(
    'fall, Arabic',
    () => formatChange('-2.31', { ...AR, precision: 2 }),
    `${LRI}\u22122.31 US$${PDI}`,
    'down',
  ),
  signedCase('percent rise, Arabic', () => formatPercent('0.0125', AR), `${LRI}+1.25%${PDI}`, 'up'),
  signedCase(
    'percent fall, Arabic',
    () => formatPercent('-0.0125', AR),
    `${LRI}\u22121.25%${PDI}`,
    'down',
  ),
  {
    name: 'market cap in trillions, Arabic',
    run: () => formatCompactCurrency('2950000000000', AR),
    expected: `${LRI}2.95${PDI} ترليون ${LRI}US$${PDI}`,
  },
  {
    name: 'market cap in billions, Arabic',
    run: () => formatCompactCurrency('350000000000', AR),
    expected: `${LRI}350${PDI} مليار ${LRI}US$${PDI}`,
  },
  {
    name: 'volume, Arabic',
    run: () => formatCompactNumber(48213900, AR),
    expected: `${LRI}48.2${PDI} مليون`,
  },
  {
    name: 'seconds, Arabic',
    run: () => formatNumber(1234.56, { ...AR, fractionDigits: 1 }),
    expected: `${LRI}1,234.6${PDI}`,
  },
  {
    name: 'time, Arabic, 12-hour',
    run: () => formatTime(TIMESTAMP, { ...AR, ...UTC, hour12: true }),
    expected: '2:31 م',
  },
  {
    name: 'time, Arabic, 24-hour',
    run: () => formatTime(TIMESTAMP, { ...AR, ...UTC, hour12: false }),
    expected: '14:31',
  },
  {
    name: 'date and time, Arabic',
    run: () => formatDateTime(TIMESTAMP, { ...AR, ...UTC, hour12: true }),
    expected: '26 نوفمبر، 2:31 م',
  },
];

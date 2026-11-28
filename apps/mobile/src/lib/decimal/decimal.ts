// Exact derivations on decimal strings, as the numbers record, 0007, decides: the change, the
// change as a ratio of the reference, and a tick's direction. Prices never pass through a float.
// The tone of a change comes from its rounded, displayed value, which lib/format derives.
import BigJs from 'big.js';

import type { DecimalString } from '@/lib/format';

// An independent constructor, so these settings never reach other code that uses big.js.
const Exact = BigJs();
// A JavaScript number passed by mistake throws instead of losing digits.
Exact.strict = true;
// big.js's defaults, set explicitly: 20 decimal places for division, rounding half up.
Exact.DP = 20;
Exact.RM = Exact.roundHalfUp;

/** Which way a value moved: `none` when it didn't change. */
export type Direction = 'up' | 'down' | 'none';

function decimalPlaces(value: DecimalString): number {
  const dot = value.indexOf('.');
  return dot === -1 ? 0 : value.length - dot - 1;
}

// toFixed keeps the sign of a zero result, such as "-0.00", which the wire format never uses.
function withoutNegativeZero(value: BigJs, places?: number): DecimalString {
  const text = places === undefined ? value.toFixed() : value.toFixed(places);
  return value.eq('0') ? text.replace('-', '') : text;
}

/** The exact difference `price - reference`, at the inputs' number of decimals, such as "2.31". */
export function change(price: DecimalString, reference: DecimalString): DecimalString {
  const places = Math.max(decimalPlaces(price), decimalPlaces(reference));
  return withoutNegativeZero(new Exact(price).minus(reference), places);
}

/**
 * The change as a ratio of the reference, such as "0.0125" for 1.25%, to 20 decimal places, in
 * plain notation, so Intl never reads an exponent. `undefined` when the reference is zero.
 */
export function changeRatio(
  price: DecimalString,
  reference: DecimalString,
): DecimalString | undefined {
  const base = new Exact(reference);
  if (base.eq('0')) return undefined;
  return withoutNegativeZero(new Exact(price).minus(base).div(base));
}

/**
 * The price halfway between `a` and `b`, at the inputs' number of decimals, rounding half up, such
 * as "100.01" between "100.00" and "100.01". The chart fills a short series with these.
 */
export function midpoint(a: DecimalString, b: DecimalString): DecimalString {
  const places = Math.max(decimalPlaces(a), decimalPlaces(b));
  return withoutNegativeZero(new Exact(a).plus(b).div('2'), places);
}

/** Which way `next` moved from `previous`, compared exactly. */
export function direction(previous: DecimalString, next: DecimalString): Direction {
  const comparison = new Exact(next).cmp(previous);
  return comparison > 0 ? 'up' : comparison < 0 ? 'down' : 'none';
}

/**
 * A change ratio as the whole hundredths of a percent it's displayed with, such as 315 for
 * "0.031499" (+3.15%) or -1 for "-0.00005" (-0.01%), rounding half away from zero as the shown
 * percentage does. Comparing these, rather than exact ratios, compares what the user sees.
 */
export function percentHundredths(ratio: DecimalString): number {
  // `|| 0` turns big.js's negative zero, as for "-0.00004", into 0.
  return Number(new Exact(ratio).times('10000').round(0, Exact.roundHalfUp).toFixed(0)) || 0;
}

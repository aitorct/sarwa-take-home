import { z } from 'zod';

// Record 0007's machine format: an optional minus, digits without leading zeros, then optionally a
// dot and digits. No separators, currency symbols or exponents.
const DECIMAL_PATTERN = /^-?(0|[1-9]\d*)(\.\d+)?$/;
const NEGATIVE_ZERO = /^-0(\.0+)?$/;

/** A decimal string, the one format every price and money amount travels in. */
export const Decimal = z
  .string()
  .regex(DECIMAL_PATTERN, 'A decimal is digits with an optional minus and fraction')
  .refine((value) => !NEGATIVE_ZERO.test(value), 'Zero is written without a minus');
export type Decimal = z.infer<typeof Decimal>;

/** A decimal that isn't negative, such as a price. */
export const Price = Decimal.refine((value) => !value.startsWith('-'), 'A price is never negative');
export type Price = z.infer<typeof Price>;

/** A decimal with no fraction and no sign, such as a market cap in whole dollars. */
export const WholeAmount = Price.refine(
  (value) => !value.includes('.'),
  'A whole amount has no fraction',
);
export type WholeAmount = z.infer<typeof WholeAmount>;

/** The number of digits after the dot. */
export function decimalPlaces(value: string): number {
  const dot = value.indexOf('.');
  return dot === -1 ? 0 : value.length - dot - 1;
}

/** Whether a decimal carries exactly the given number of decimals, trailing zeros included. */
export function hasPrecision(value: string, precision: number): boolean {
  return decimalPlaces(value) === precision;
}

/**
 * Compares two decimals that aren't negative, exactly, without converting them to floats.
 * Returns a negative number, zero or a positive number, like a sort comparator.
 */
export function compareDecimals(a: string, b: string): number {
  const [aWhole = '', aFraction = ''] = a.split('.');
  const [bWhole = '', bFraction = ''] = b.split('.');
  if (aWhole.length !== bWhole.length) return aWhole.length - bWhole.length;
  if (aWhole !== bWhole) return aWhole < bWhole ? -1 : 1;
  const length = Math.max(aFraction.length, bFraction.length);
  const aPadded = aFraction.padEnd(length, '0');
  const bPadded = bFraction.padEnd(length, '0');
  if (aPadded === bPadded) return 0;
  return aPadded < bPadded ? -1 : 1;
}

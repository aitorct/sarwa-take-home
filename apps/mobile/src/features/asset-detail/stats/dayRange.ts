// The 24-hour low and high, extended by the live price, so they never contradict it (plan 007,
// Decisions 11 and 14). The tiles and the 1D chart's labels both read them, so they agree.
import { useLiveQuote, useLiveStats } from '@/core/realtime';
import { direction } from '@/lib/decimal';

export type DayRange = Readonly<{ low: string; high: string }>;

/** The lower and the higher of two exact prices. */
function lower(a: string, b: string): string {
  return direction(a, b) === 'down' ? b : a;
}
function higher(a: string, b: string): string {
  return direction(a, b) === 'up' ? b : a;
}

/** The 24-hour low and high, extended by `price`. */
export function extendRange(low: string, high: string, price: string): DayRange {
  return { low: lower(low, price), high: higher(high, price) };
}

/** The 24-hour low and high, live, or undefined before the first quote. */
export function useDayRange(id: string): DayRange | undefined {
  const stats = useLiveStats(id);
  const headline = useLiveQuote(id);
  if (!stats) return undefined;
  if (!headline) return { low: stats.low24h, high: stats.high24h };
  return extendRange(stats.low24h, stats.high24h, headline.price);
}

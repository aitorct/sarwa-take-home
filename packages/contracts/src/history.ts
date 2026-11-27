import { z } from 'zod';

import { Price } from './decimal.ts';
import { Timestamp } from './quote.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const RANGE_IDS = ['1D', '1W', '1M', '3M', '1Y', '5Y'] as const;

/** A chart range. Clients ask only for ranges they know, so this set is closed. */
export const Range = z.enum(RANGE_IDS);
export type Range = z.infer<typeof Range>;

export type RangeGrid = {
  /** How far back the range reaches. */
  readonly window: number;
  /** The grid step its points sit on, aligned to the Unix epoch. */
  readonly step: number;
};

/**
 * Each range's window and step, in milliseconds. The steps divide each other, so wherever two
 * ranges overlap, every point of the coarser one is also a point of the finer one.
 */
export const RANGES: Readonly<Record<Range, RangeGrid>> = {
  '1D': { window: DAY, step: 5 * MINUTE },
  '1W': { window: 7 * DAY, step: 30 * MINUTE },
  '1M': { window: 30 * DAY, step: 2 * HOUR },
  '3M': { window: 90 * DAY, step: 6 * HOUR },
  '1Y': { window: 365 * DAY, step: DAY },
  '5Y': { window: 1826 * DAY, step: 7 * DAY },
};

/** The sparkline's step: a fixed grid of 1D points, so a refetch keeps the same shape. */
export const SPARKLINE_STEP_MS = 20 * MINUTE;

export const HistoryPoint = z.object({ ts: Timestamp, price: Price });
export type HistoryPoint = z.infer<typeof HistoryPoint>;

/** Prices on a fixed grid: `points[i]` is the price at `start + i * step`. */
export const SampledSeries = z.object({
  start: Timestamp,
  step: z.int().min(1),
  points: z.array(Price),
});
export type SampledSeries = z.infer<typeof SampledSeries>;

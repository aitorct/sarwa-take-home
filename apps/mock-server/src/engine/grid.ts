// Time on the market's grids, all aligned to the Unix epoch, in milliseconds.
export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
/** The market never closes, so volatility and trends spread over a 365-day year. */
export const YEAR = 365 * DAY;

/** The walk's step and the bars' length: every 5 minutes. */
export const BAR = 5 * MINUTE;

/** The latest multiple of `step` at or before `time`. */
export function floorTo(time: number, step: number): number {
  return Math.floor(time / step) * step;
}

/** The first multiple of `step` strictly after `time`. */
export function nextAfter(time: number, step: number): number {
  return floorTo(time, step) + step;
}

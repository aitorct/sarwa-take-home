import { BAR, DAY } from './grid.ts';

/** 5-minute points reach back at least this far, which covers 3M's window and one of its steps. */
export const FIVE_MINUTE_RETENTION = 91 * DAY;
/** Daily points reach back at least this far, which covers 5Y's window and one of its steps. */
export const DAILY_RETENTION = 1846 * DAY;

/**
 * One asset's walk, as log prices on two regular grids: daily points from `dailyStart`, then
 * 5-minute points from `fiveStart`, a day boundary, to the latest step. Every range samples it.
 */
export class Series {
  #daily: number[];
  #dailyStart: number;
  #five: number[];
  #fiveStart: number;

  constructor(dailyStart: number, daily: number[], fiveStart: number, five: number[]) {
    if (fiveStart % DAY !== 0 || dailyStart + daily.length * DAY !== fiveStart) {
      throw new Error('The daily points must run up to the first 5-minute point, a day boundary');
    }
    this.#dailyStart = dailyStart;
    this.#daily = daily;
    this.#fiveStart = fiveStart;
    this.#five = five;
  }

  /** The time of the latest point. */
  get end(): number {
    return this.#fiveStart + (this.#five.length - 1) * BAR;
  }

  get earliest(): number {
    return this.#dailyStart;
  }

  /** How many points each grid holds, for the memory bound's test. */
  get sizes(): { readonly daily: number; readonly fiveMinute: number } {
    return { daily: this.#daily.length, fiveMinute: this.#five.length };
  }

  /** The log price at a grid time: any 5-minute boundary since `fiveStart`, or an earlier day. */
  logAt(time: number): number {
    if (time >= this.#fiveStart) {
      const value = this.#five[(time - this.#fiveStart) / BAR];
      if (value === undefined)
        throw new RangeError(`No 5-minute point at ${new Date(time).toISOString()}`);
      return value;
    }
    const value = this.#daily[(time - this.#dailyStart) / DAY];
    if (value === undefined)
      throw new RangeError(`No daily point at ${new Date(time).toISOString()}`);
    return value;
  }

  /** Adds the next 5-minute point. */
  push(logPrice: number): void {
    this.#five.push(logPrice);
  }

  /**
   * Keeps the storage bounded: 5-minute points older than their retention collapse into daily
   * points, a day at a time, and daily points older than theirs are dropped.
   */
  compact(now: number): void {
    const pointsPerDay = DAY / BAR;
    while (
      now - this.#fiveStart > FIVE_MINUTE_RETENTION + DAY &&
      this.#five.length > pointsPerDay
    ) {
      this.#daily.push(this.#five[0]!);
      this.#five.splice(0, pointsPerDay);
      this.#fiveStart += DAY;
    }
    const stale = Math.floor((now - DAILY_RETENTION - DAY - this.#dailyStart) / DAY);
    if (stale > 0) {
      this.#daily.splice(0, stale);
      this.#dailyStart += stale * DAY;
    }
  }
}

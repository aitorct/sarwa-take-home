// The market as a function of time, as plan 004, Decisions 2 and 3, describe. Each asset's price is
// a deterministic function of the seed and the time: a geometric Brownian motion walk anchored at a
// fixed date, with ticks inside each 5-minute bar following a Brownian bridge between its endpoints.
// Nothing depends on when the server started, so a restart answers the same for the same moment.
import {
  RANGES,
  SPARKLINE_STEP_MS,
  type AssetDetail,
  type AssetListItem,
  type HistoryPoint,
  type HistoryResponse,
  type MarketAsset,
  type Quote,
  type Range,
} from '@markets/contracts';

import { FALLBACK_LANGUAGE, type DescriptionLanguage, type UniverseAsset } from '../universe.ts';
import { formatMinor, toMinor, wholeAmount } from './decimal.ts';
import { BAR, DAY, floorTo, nextAfter, SECOND, YEAR } from './grid.ts';
import { Random, streamFor } from './random.ts';
import { DAILY_RETENTION, Series } from './series.ts';

/** Ticks never fall more than this far apart, across bar boundaries too. */
export const MAX_TICK_GAP = 4 * SECOND;
const MIN_TICK_GAP = 50;
/** A bar's first tick falls within this long after its start, and its last within this long before its end. */
const EDGE = 2 * SECOND;
/** Mean tick gaps, from the largest asset to the smallest, at a tick rate of 1. */
const FASTEST_MEAN_GAP = 400;
const SLOWEST_MEAN_GAP = 1500;
/** Each gap is the mean gap times a uniform draw between these, so ticks never fall in step. */
const GAP_JITTER_LOW = 0.3;
const GAP_JITTER_HIGH = 1.7;
/**
 * Inside a bar, each tick moves the price by about this many minor units, so every row looks live.
 * A $25 stock at 20% volatility would otherwise move a cent only every 20 seconds or more.
 */
const LIVE_TICK_UNITS = 1.6;
/** Bars of the last 25 hours keep their high, low and volume, for the 24-hour window. */
const KEPT_BARS = 300;
/** Bars whose ticks stay in memory: the current one and a few before it. */
const CACHED_TICK_BARS = 3;
const BACKWARD_FIVE_MINUTE_DAYS = 90;

export type MarketOptions = {
  readonly universe: readonly UniverseAsset[];
  readonly seed: number;
  /** The moment each asset's universe price describes. */
  readonly anchor: number;
  /** Multiplies how often assets tick; history doesn't change with it. */
  readonly tickRate: number;
  /** The moment the market starts serving from. */
  readonly now: number;
};

type BarTicks = {
  readonly index: number;
  readonly times: Float64Array;
  readonly prices: Float64Array;
  // Each tick's running high, low and volume since the bar opened, its opening price included.
  readonly highs: Float64Array;
  readonly highTimes: Float64Array;
  readonly lows: Float64Array;
  readonly lowTimes: Float64Array;
  readonly volumes: Float64Array;
};

type BarSummary = {
  readonly high: number;
  readonly highTime: number;
  readonly low: number;
  readonly lowTime: number;
  readonly volume: number;
  readonly lastTime: number;
};

type WindowStats = {
  readonly high: number;
  readonly highTime: number;
  readonly low: number;
  readonly lowTime: number;
  readonly volume: number;
};

/** One tick: its time and its price, in minor units. */
export type Tick = { readonly ts: number; readonly price: number };

/** A quote with its prices in minor units, and the times of the 24-hour high and low. */
type Ticker = {
  readonly quote: Quote;
  readonly price: number;
  readonly high: number;
  readonly highTime: number;
  readonly low: number;
  readonly lowTime: number;
};

/** One asset's walk, bars and ticks. */
class AssetMarket {
  readonly asset: UniverseAsset;
  readonly series: Series;
  readonly #seed: number;
  readonly #scale: number;
  readonly #drift: number;
  readonly #meanGap: number;
  readonly #baseMeanGap: number;
  readonly #barVolume: number;
  readonly #forward: Random;
  #forwardLog: number;
  readonly #summaries = new Map<number, BarSummary>();
  readonly #ticks = new Map<number, BarTicks>();
  #window: { readonly bar: number; readonly stats: WindowStats } | undefined;

  constructor(asset: UniverseAsset, rank: number, count: number, options: MarketOptions) {
    this.asset = asset;
    this.#seed = options.seed;
    this.#scale = 10 ** asset.precision;
    // The trend is the walk's median growth, so it drifts in log space at exactly that rate.
    this.#drift = asset.trend;
    this.#baseMeanGap =
      FASTEST_MEAN_GAP + ((SLOWEST_MEAN_GAP - FASTEST_MEAN_GAP) * rank) / Math.max(1, count - 1);
    this.#meanGap = this.#baseMeanGap / options.tickRate;
    this.#barVolume = asset.averageDailyVolume / (DAY / BAR);

    // Before the anchor, the walk runs backward: every 5 minutes for 90 days, then daily.
    const anchorLog = Math.log(Number(asset.price));
    const backward = new Random(streamFor(options.seed, asset.id, 'backward'));
    const fiveSteps = (BACKWARD_FIVE_MINUTE_DAYS * DAY) / BAR;
    const five: number[] = new Array<number>(fiveSteps + 1);
    five[fiveSteps] = anchorLog;
    for (let step = fiveSteps - 1; step >= 0; step--) {
      five[step] = this.#stepBack(five[step + 1]!, BAR, backward);
    }
    const fiveStart = options.anchor - BACKWARD_FIVE_MINUTE_DAYS * DAY;
    const dailySteps = Math.ceil((DAILY_RETENTION + 2 * DAY) / DAY) - BACKWARD_FIVE_MINUTE_DAYS;
    const daily: number[] = new Array<number>(dailySteps);
    let log = five[0]!;
    for (let step = dailySteps - 1; step >= 0; step--) {
      log = this.#stepBack(log, DAY, backward);
      daily[step] = log;
    }
    this.series = new Series(fiveStart - dailySteps * DAY, daily, fiveStart, five);

    // After it, the walk runs forward from the anchor, one 5-minute step at a time.
    this.#forward = new Random(streamFor(options.seed, asset.id, 'forward'));
    this.#forwardLog = anchorLog;
  }

  #stepBack(log: number, duration: number, random: Random): number {
    const years = duration / YEAR;
    return log - this.#drift * years - this.asset.volatility * Math.sqrt(years) * random.normal();
  }

  /** Extends the forward walk so the 5-minute point at `time`, or after it, exists. */
  extendTo(time: number): void {
    const years = BAR / YEAR;
    const spread = this.asset.volatility * Math.sqrt(years);
    while (this.series.end < time) {
      this.#forwardLog += this.#drift * years + spread * this.#forward.normal();
      this.series.push(this.#forwardLog);
    }
  }

  minorAt(gridTime: number): number {
    return toMinor(this.series.logAt(gridTime), this.#scale);
  }

  format(minor: number): string {
    return formatMinor(minor, this.asset.precision);
  }

  /** The bar's ticks, built from its own stream, so any bar can be rebuilt in any order. */
  barTicks(index: number): BarTicks {
    const cached = this.#ticks.get(index);
    if (cached) return cached;

    const start = index * BAR;
    const end = start + BAR;
    this.extendTo(end);
    const openLog = this.series.logAt(start);
    const closeLog = this.series.logAt(end);
    const random = new Random(streamFor(this.#seed, this.asset.id, 'bar', index));

    // The bar's volume, log-normal around the asset's average, spread evenly over its ticks.
    const volumeSpread = 0.35;
    const volume = Math.max(
      1,
      Math.round(
        this.#barVolume * Math.exp(volumeSpread * random.normal() - volumeSpread ** 2 / 2),
      ),
    );

    // Tick times: the first within 2 seconds after the start, gaps jittered around the asset's mean,
    // and the last within 2 seconds before the end, so no gap passes 4 seconds, across boundaries
    // too. The jitter is bounded rather than exponential: an exponential tail leaves the slowest
    // stocks waiting several seconds between ticks often enough that a row looks frozen.
    const times: number[] = [start + 1 + Math.floor(random.uniform() * (EDGE - 1))];
    for (;;) {
      const jitter = GAP_JITTER_LOW + (GAP_JITTER_HIGH - GAP_JITTER_LOW) * random.uniform();
      const gap = Math.min(
        MAX_TICK_GAP,
        Math.max(MIN_TICK_GAP, Math.round(this.#meanGap * jitter)),
      );
      const next = times[times.length - 1]! + gap;
      if (next >= end) break;
      times.push(next);
    }
    const last = times[times.length - 1]!;
    if (last < end - EDGE) {
      const earliest = Math.max(last + MIN_TICK_GAP, end - EDGE);
      times.push(earliest + Math.floor(random.uniform() * (end - earliest)));
    }

    // Prices: a Brownian bridge from the opening price to the closing price, which the last tick
    // carries. Its volatility is set so each tick moves the shown price, and the endpoints, and so
    // every grid point and range, stay those of the walk.
    const count = times.length;
    const closeTime = times[count - 1]!;
    const unitMove = LIVE_TICK_UNITS / this.#scale / Math.exp(openLog);
    const bridgeVolatility = Math.max(
      this.asset.volatility,
      unitMove / Math.sqrt(this.#baseMeanGap / YEAR),
    );
    // Whole minor units, which a Float64Array holds exactly up to 2^53: a price of $90 million at
    // eight decimals, where an Int32Array would wrap at $21.47.
    const prices = new Float64Array(count);
    let log = openLog;
    let previous = start;
    for (let tick = 0; tick < count - 1; tick++) {
      const time = times[tick]!;
      const elapsed = (time - previous) / YEAR;
      const remaining = (closeTime - previous) / YEAR;
      const after = (closeTime - time) / YEAR;
      log += ((closeLog - log) * elapsed) / remaining;
      log += bridgeVolatility * Math.sqrt((elapsed * after) / remaining) * random.normal();
      prices[tick] = toMinor(log, this.#scale);
      previous = time;
    }
    prices[count - 1] = toMinor(closeLog, this.#scale);

    const open = toMinor(openLog, this.#scale);
    const highs = new Float64Array(count);
    const highTimes = new Float64Array(count);
    const lows = new Float64Array(count);
    const lowTimes = new Float64Array(count);
    const volumes = new Float64Array(count);
    let high = open;
    let highTime = start;
    let low = open;
    let lowTime = start;
    for (let tick = 0; tick < count; tick++) {
      const price = prices[tick]!;
      if (price > high) {
        high = price;
        highTime = times[tick]!;
      }
      if (price < low) {
        low = price;
        lowTime = times[tick]!;
      }
      highs[tick] = high;
      highTimes[tick] = highTime;
      lows[tick] = low;
      lowTimes[tick] = lowTime;
      volumes[tick] = Math.round((volume * (tick + 1)) / count);
    }

    const ticks: BarTicks = {
      index,
      times: Float64Array.from(times),
      prices,
      highs,
      highTimes,
      lows,
      lowTimes,
      volumes,
    };
    this.#ticks.set(index, ticks);
    if (this.#ticks.size > CACHED_TICK_BARS) {
      const oldest = Math.min(...this.#ticks.keys());
      this.#ticks.delete(oldest);
    }
    return ticks;
  }

  barSummary(index: number): BarSummary {
    const cached = this.#summaries.get(index);
    if (cached) return cached;
    const ticks = this.barTicks(index);
    const last = ticks.times.length - 1;
    const summary: BarSummary = {
      high: ticks.highs[last]!,
      highTime: ticks.highTimes[last]!,
      low: ticks.lows[last]!,
      lowTime: ticks.lowTimes[last]!,
      volume: ticks.volumes[last]!,
      lastTime: ticks.times[last]!,
    };
    this.#summaries.set(index, summary);
    return summary;
  }

  /** The high, low and volume of the window's complete bars, from `first` up to `current`. */
  #windowStats(first: number, current: number): WindowStats {
    if (this.#window?.bar === current) return this.#window.stats;
    let high = -1;
    let highTime = 0;
    let low = Number.MAX_SAFE_INTEGER;
    let lowTime = 0;
    let volume = 0;
    for (let index = first; index < current; index++) {
      const bar = this.barSummary(index);
      if (bar.high > high) {
        high = bar.high;
        highTime = bar.highTime;
      }
      if (bar.low < low) {
        low = bar.low;
        lowTime = bar.lowTime;
      }
      volume += bar.volume;
    }
    const stats = { high, highTime, low, lowTime, volume };
    this.#window = { bar: current, stats };
    return stats;
  }

  /** The index of the last tick at or before `time` in a bar, or -1 before its first tick. */
  static lastTickAt(ticks: BarTicks, time: number): number {
    let low = 0;
    let high = ticks.times.length - 1;
    let found = -1;
    while (low <= high) {
      const middle = (low + high) >> 1;
      if (ticks.times[middle]! <= time) {
        found = middle;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }
    return found;
  }

  /** The full 24-hour ticker at `at`, with its prices in minor units and each extreme's time. */
  ticker(at: number): Ticker {
    const current = Math.floor(at / BAR);
    // The current bar first: building it extends the walk to `at`.
    const ticks = this.barTicks(current);
    const referenceTime = floorTo(at - DAY, BAR);
    const reference = this.minorAt(referenceTime);
    const window = this.#windowStats(referenceTime / BAR, current);
    const tick = AssetMarket.lastTickAt(ticks, at);
    let price: number;
    let ts: number;
    let high = window.high;
    let highTime = window.highTime;
    let low = window.low;
    let lowTime = window.lowTime;
    let volume = window.volume;
    if (tick >= 0) {
      price = ticks.prices[tick]!;
      ts = ticks.times[tick]!;
      if (ticks.highs[tick]! > high) {
        high = ticks.highs[tick]!;
        highTime = ticks.highTimes[tick]!;
      }
      if (ticks.lows[tick]! < low) {
        low = ticks.lows[tick]!;
        lowTime = ticks.lowTimes[tick]!;
      }
      volume += ticks.volumes[tick]!;
    } else {
      // Before the bar's first tick, the price is the last tick of the bar before.
      price = this.minorAt(current * BAR);
      ts = this.barSummary(current - 1).lastTime;
    }

    return {
      quote: {
        id: this.asset.id,
        price: this.format(price),
        ts,
        reference24h: this.format(reference),
        reference24hTs: referenceTime,
        high24h: this.format(high),
        low24h: this.format(low),
        volume24h: volume,
      },
      price,
      high,
      highTime,
      low,
      lowTime,
    };
  }

  /** Ticks in (from, to], oldest first. */
  ticksBetween(from: number, to: number): Tick[] {
    const ticks: Tick[] = [];
    for (let index = Math.floor(from / BAR); index <= Math.floor(to / BAR); index++) {
      const bar = this.barTicks(index);
      for (let tick = AssetMarket.lastTickAt(bar, from) + 1; tick < bar.times.length; tick++) {
        const ts = bar.times[tick]!;
        if (ts > to) break;
        ticks.push({ ts, price: bar.prices[tick]! });
      }
    }
    return ticks;
  }

  /** Whether the asset ticked in (from, to]. */
  tickedBetween(from: number, to: number): boolean {
    if (to - from >= MAX_TICK_GAP) return true;
    for (let index = Math.floor(from / BAR); index <= Math.floor(to / BAR); index++) {
      const bar = this.barTicks(index);
      const next = bar.times[AssetMarket.lastTickAt(bar, from) + 1];
      if (next !== undefined && next <= to) return true;
    }
    return false;
  }

  /** Drops what the window no longer needs. */
  compact(now: number): void {
    this.series.compact(now);
    const oldest = Math.floor(now / BAR) - KEPT_BARS;
    for (const index of this.#summaries.keys()) {
      if (index < oldest) this.#summaries.delete(index);
    }
  }

  get keptBars(): number {
    return this.#summaries.size;
  }
}

/** The simulated market: quotes, the list, details and history at any moment it has reached. */
export class Market {
  readonly #assets = new Map<string, AssetMarket>();
  readonly #order: readonly string[];

  constructor(options: MarketOptions) {
    options.universe.forEach((asset, rank) => {
      this.#assets.set(asset.id, new AssetMarket(asset, rank, options.universe.length, options));
    });
    this.#order = options.universe.map((asset) => asset.id);
    this.advance(options.now);
  }

  /** Moves the market to `now`: extends every walk and keeps storage bounded. */
  advance(now: number): void {
    for (const asset of this.#assets.values()) {
      asset.extendTo(nextAfter(now, BAR));
      asset.compact(now);
      // Builds the 24-hour window, so the first quote doesn't pay for it.
      asset.ticker(now);
    }
  }

  get ids(): readonly string[] {
    return this.#order;
  }

  has(id: string): boolean {
    return this.#assets.has(id);
  }

  #asset(id: string): AssetMarket {
    const asset = this.#assets.get(id);
    if (!asset) throw new RangeError(`No asset with the id ${id}`);
    return asset;
  }

  quote(id: string, at: number): Quote {
    return this.#asset(id).ticker(at).quote;
  }

  #marketAsset(market: AssetMarket, ticker: Ticker): MarketAsset {
    const { asset } = market;
    return {
      id: asset.id,
      symbol: asset.symbol,
      name: asset.name,
      assetClass: asset.assetClass,
      currency: asset.currency,
      precision: asset.precision,
      sector: asset.sector,
      marketCap: wholeAmount(ticker.price, asset.precision, asset.sharesOutstanding),
    };
  }

  listItem(id: string, at: number): AssetListItem {
    const market = this.#asset(id);
    const ticker = market.ticker(at);
    const { quote } = ticker;
    // The 1D points on a fixed 20-minute grid after the reference; the app draws the reference
    // first and the live price last.
    const start = nextAfter(quote.reference24hTs, SPARKLINE_STEP_MS);
    const points: string[] = [];
    for (let time = start; time <= at; time += SPARKLINE_STEP_MS) {
      points.push(market.format(market.minorAt(time)));
    }
    return {
      ...this.#marketAsset(market, ticker),
      quote,
      sparkline: { start, step: SPARKLINE_STEP_MS, points },
    };
  }

  /** Every asset, ordered by market cap as of `at`, ties broken by id. */
  list(at: number, ids: readonly string[] = this.#order): AssetListItem[] {
    return ids
      .map((id) => this.listItem(id, at))
      .sort((a, b) => {
        const difference = BigInt(b.marketCap) - BigInt(a.marketCap);
        if (difference !== 0n) return difference > 0n ? 1 : -1;
        return a.id < b.id ? -1 : 1;
      });
  }

  /** The asset, its description in `language` and its quote, as of `at`. */
  detail(id: string, at: number, language: DescriptionLanguage = FALLBACK_LANGUAGE): AssetDetail {
    const market = this.#asset(id);
    const ticker = market.ticker(at);
    return {
      ...this.#marketAsset(market, ticker),
      description: market.asset.description[language],
      descriptionLanguage: language,
      quote: ticker.quote,
    };
  }

  /**
   * A range's points on its grid, from the grid point at or before the window's start to the
   * current price. 1D adds the ticks of the 24-hour high and low when no grid point reaches them.
   */
  history(id: string, range: Range, at: number): HistoryResponse {
    const market = this.#asset(id);
    // The ticker first: it extends the walk to `at`, so every grid point below exists.
    const ticker = market.ticker(at);
    const { window, step } = RANGES[range];
    const prices = new Map<number, number>();
    for (let time = floorTo(at - window, step); time <= at; time += step) {
      prices.set(time, market.minorAt(time));
    }

    if (range === '1D') {
      const gridPrices = [...prices.values()];
      if (Math.max(...gridPrices) < ticker.high) prices.set(ticker.highTime, ticker.high);
      if (Math.min(...gridPrices) > ticker.low) prices.set(ticker.lowTime, ticker.low);
    }
    if (!prices.has(at)) prices.set(at, ticker.price);

    const points: HistoryPoint[] = [...prices.entries()]
      .sort(([a], [b]) => a - b)
      .map(([ts, price]) => ({ ts, price: market.format(price) }));
    return { id, range, points };
  }

  /** The ids of assets that ticked in (from, to]. */
  tickedBetween(from: number, to: number): string[] {
    return this.#order.filter((id) => this.#asset(id).tickedBetween(from, to));
  }

  /** An asset's ticks in (from, to], for tests and the stream's checks. */
  ticks(id: string, from: number, to: number): Tick[] {
    return this.#asset(id).ticksBetween(from, to);
  }

  /** How much each asset keeps, for the memory bound's test. */
  storage(id: string): {
    readonly daily: number;
    readonly fiveMinute: number;
    readonly bars: number;
  } {
    const market = this.#asset(id);
    return { ...market.series.sizes, bars: market.keptBars };
  }
}

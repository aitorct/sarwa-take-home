// The gallery's own market, built from the fakes that tests use, so its rows' prices and connection
// are set by hand while the app's market runs on. Its stream connects through a fake socket that
// the gallery keeps live with a heartbeat every second, as the server does; dropping that socket
// makes prices stale through the app's own path, once the 3-second grace has passed.
//
// The rows use real ids, since a row's star is the real watchlist's: swiping one adds the stock to
// the app's watchlist, and an id the market doesn't know would be saved there.
import type { Quote, SampledSeries } from '@markets/contracts';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { assetKeys, type ListedAsset } from '@/core/api';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';

const HOUR = 3_600_000;
/** The 1D sparkline's step, as the server samples it. */
const STEP = 20 * 60_000;
const POINTS = 72;

export type GallerySample = { asset: ListedAsset; quote: Quote };

/**
 * A seeded random walk of `POINTS` prices from `from` to `to`, at two decimals: a walk pinned at
 * both ends, so it wanders as a day's prices do and still lands on the change it shows.
 */
function walk(from: number, to: number, seed: number, volatility = 0.003): string[] {
  let state = seed;
  const random = () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
  const steps = Array.from({ length: POINTS }, (_, index) =>
    index === 0 ? 0 : (random() - 0.5) * 2 * volatility * from,
  );
  const wander = steps.map((_, index) => steps.slice(0, index + 1).reduce((a, b) => a + b, 0));
  const last = wander[POINTS - 1] ?? 0;
  return wander.map((value, index) => {
    const along = index / (POINTS - 1);
    return (from + (to - from) * along + value - last * along).toFixed(2);
  });
}

/** One stock: its list entry and a quote consistent with it, the price within its 24-hour range. */
export function sample(
  id: string,
  name: string,
  reference: number,
  price: number,
  points: string[],
): GallerySample {
  const now = Date.now();
  const values = [...points.map(Number), reference, price];
  const referenceTs = now - 24 * HOUR;
  const series: SampledSeries = { start: referenceTs + STEP, step: STEP, points };
  return {
    asset: {
      id,
      symbol: id,
      name,
      assetClass: 'stock',
      currency: 'USD',
      precision: 2,
      sector: 'technology',
      marketCap: '1000000000000',
      sparkline: series,
    },
    quote: {
      id,
      price: price.toFixed(2),
      ts: now,
      reference24h: reference.toFixed(2),
      reference24hTs: referenceTs,
      high24h: Math.max(...values).toFixed(2),
      low24h: Math.min(...values).toFixed(2),
      volume24h: 1_000_000,
    },
  };
}

/** The rows' samples: up, down, unchanged, a watched one, and one for the right-to-left row. */
export const ROW_SAMPLES = {
  up: sample('AAPL', 'Apple Inc.', 187.5, 189.23, walk(187.5, 189.1, 3)),
  down: sample('MSFT', 'Microsoft Corp.', 415, 410.12, walk(415, 410.3, 7)),
  neutral: sample('KO', 'The Coca-Cola Co.', 62.4, 62.4, walk(62.4, 62.4, 11)),
  watched: sample('NVDA', 'NVIDIA Corp.', 131.05, 133.4, walk(131.05, 133.2, 5)),
  rtl: sample('AMZN', 'Amazon.com Inc.', 178.25, 179.36, walk(178.25, 179.2, 13)),
};

/** The sparklines' samples, under ids no list uses, so their quotes never mix with the rows'. */
export const SPARKLINE_SAMPLES = {
  up: sample('GALLERY-UP', 'Up', 100, 103.2, walk(100, 103, 17)),
  down: sample('GALLERY-DOWN', 'Down', 100, 96.4, walk(100, 96.6, 19)),
  neutral: sample('GALLERY-NEUTRAL', 'Unchanged', 100, 100, walk(100, 100, 23)),
  single: sample('GALLERY-SINGLE', 'One point', 100, 100.6, ['100.00']),
  flat: sample(
    'GALLERY-FLAT',
    'Flat',
    100,
    100,
    Array.from({ length: POINTS }, () => '100.00'),
  ),
};

/**
 * The Watchlist section's rows, under ids the real watchlist never holds, so removing them there
 * leaves the app's watchlist as it is.
 */
export const WATCHLIST_SAMPLES = [
  sample('GALLERY-W1', 'Northwind Traders', 120, 122.4, walk(120, 122.2, 29)),
  sample('GALLERY-W2', 'Contoso Ltd.', 88, 86.9, walk(88, 87.1, 31)),
  sample('GALLERY-W3', 'Fabrikam Inc.', 240, 243.5, walk(240, 243.3, 37)),
  sample('GALLERY-W4', 'Tailspin Toys', 54, 53.2, walk(54, 53.3, 41)),
  sample('GALLERY-W5', 'Litware Corp.', 310, 311.8, walk(310, 311.6, 43)),
];

/** The preview section's stocks: a rising, a falling and a flat week, and one still loading. */
export const PREVIEW_SAMPLES = {
  up: sample('GALLERY-P-UP', 'Rising Week Inc.', 100, 106.2, walk(100, 106, 47)),
  down: sample('GALLERY-P-DOWN', 'Falling Week Corp.', 100, 93.8, walk(100, 94, 53)),
  neutral: sample('GALLERY-P-FLAT', 'Flat Week Co.', 100, 100, walk(100, 100, 59)),
  loading: sample('GALLERY-P-LOAD', 'Loading Week Ltd.', 100, 101.4, walk(100, 101.2, 61)),
};

/**
 * The Biggest moves section's stocks, under real ids no other section uses, since a tile's menu
 * watches through the real watchlist. Each starts against a reference of 100, so a price reads as
 * its change.
 */
export const MOVES_SAMPLES = [
  sample('TSLA', 'Tesla Inc.', 100, 103.15, walk(100, 103, 83)),
  sample('LLY', 'Eli Lilly and Co.', 100, 97.92, walk(100, 98, 89)),
  sample('JPM', 'JPMorgan Chase & Co.', 100, 100.6, walk(100, 100.5, 97)),
  sample('XOM', 'Exxon Mobil Corp.', 100, 99.4, walk(100, 99.5, 101)),
];

/** A week of prices, hourly, from `from` to the price now, for the preview's cached history. */
export function weekHistory(id: string, from: number, to: number, seed: number) {
  const now = Date.now();
  const points = walk(from, to, seed, 0.01).map((price, index, all) => ({
    ts: now - (all.length - index) * 2 * HOUR,
    price,
  }));
  return { id, range: '1W' as const, points };
}

/** A new walk for the replaced sparkline, to show the cross-fade. */
export function replacedSeries(seed: number): string[] {
  return walk(100, 103, seed, 0.006);
}

const ALL = [
  ...Object.values(ROW_SAMPLES),
  ...Object.values(SPARKLINE_SAMPLES),
  ...WATCHLIST_SAMPLES,
  ...Object.values(PREVIEW_SAMPLES),
  ...MOVES_SAMPLES,
];

function createGalleryMarket() {
  // It leaves TanStack Query's online and focus managers to the app's market.
  const latest = new Map(ALL.map(({ quote }) => [quote.id, quote]));
  let topic: number | undefined;
  function pair() {
    // These four demo samples all have a 100.00 reference.
    const ranked = MOVES_SAMPLES.map(({ quote }) => latest.get(quote.id)!).sort(
      (a, b) => Number(b.price) - Number(a.price) || a.id.localeCompare(b.id),
    );
    return {
      rise: ranked.find((q) => Number(q.price) > 100)?.id ?? null,
      fall: ranked.findLast((q) => Number(q.price) < 100)?.id ?? null,
    };
  }
  const { market, sockets } = createTestMarket({
    followQueries: false,
    socket: {
      onSend(message, socket) {
        if (message.type === 'subscribe_biggest_moves') {
          topic = message.requestId;
          socket.receive({
            v: 1,
            type: 'biggest_moves',
            requestId: topic,
            kind: 'snapshot',
            ...pair(),
          });
        } else if (message.type === 'unsubscribe_biggest_moves') topic = undefined;
        else if (message.type === 'subscribe') {
          socket.receive({
            v: 1,
            type: 'snapshot',
            requestId: message.requestId,
            quotes: message.ids.flatMap((id) => latest.get(id) ?? []),
          });
        }
      },
    },
  });
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  const send = (message: unknown) => sockets.latest().receive(message);
  // The preview's weeks, cached before the first render, as a press-in's prefetch would leave them;
  // one stays loading.
  for (const [key, from, to, seed] of [
    ['up', 100, 106, 67],
    ['down', 100, 94, 71],
    ['neutral', 100, 100, 73],
  ] as const) {
    const { id } = PREVIEW_SAMPLES[key].asset;
    market.queryClient.setQueryData(assetKeys.history(id, '1W'), weekHistory(id, from, to, seed));
  }
  const stopBeating = () => {
    if (heartbeat !== undefined) clearInterval(heartbeat);
    heartbeat = undefined;
  };
  return {
    market,
    /** Opens the stream's socket with every sample's quote, and keeps it live. */
    goLive() {
      stopBeating();
      // Seeded as the list's fetch seeds the store, since the preview's rows hold no ids.
      market.store.apply(
        ALL.map((item) => item.quote),
        'rest',
      );
      market.stream.reconnectNow();
      if (!sockets.latest().isOpen) topic = undefined;
      sockets.latest().open();
      send({ v: 1, type: 'heartbeat', topics: ['biggest_moves'], ts: Date.now() });
      send({ v: 1, type: 'snapshot', quotes: [...latest.values()] });
      heartbeat = setInterval(
        () => send({ v: 1, type: 'heartbeat', topics: ['biggest_moves'], ts: Date.now() }),
        1000,
      );
    },
    /** The loading preview's week loads again, failing after the retries unless it arrives. */
    weekReloads() {
      const { id } = PREVIEW_SAMPLES.loading.asset;
      void market.queryClient.resetQueries({ queryKey: assetKeys.history(id, '1W') });
    },
    /** The loading preview's week arrives. */
    weekArrives() {
      const { id } = PREVIEW_SAMPLES.loading.asset;
      market.queryClient.setQueryData(assetKeys.history(id, '1W'), weekHistory(id, 100, 101.4, 79));
    },
    /** Drops the socket and stops answering, so prices go stale after the grace period. */
    drop() {
      stopBeating();
      sockets.latest().drop();
    },
    /** Sets the Biggest moves samples' prices, in their order, as a frame would. */
    moves(prices: readonly number[]) {
      const quotes = MOVES_SAMPLES.map(({ quote }, index) => {
        const price = prices[index] ?? Number(quote.price);
        return {
          ...quote,
          price: price.toFixed(2),
          ts: Date.now(),
          high24h: Math.max(price, Number(quote.high24h)).toFixed(2),
          low24h: Math.min(price, Number(quote.low24h)).toFixed(2),
        };
      });
      for (const q of quotes) latest.set(q.id, q);
      market.store.apply(quotes, 'frame');
      if (topic !== undefined)
        send({ v: 1, type: 'biggest_moves', requestId: topic, kind: 'update', ...pair() });
    },
    /** Moves every row's price a little, as a frame would. */
    tick() {
      const quotes = Object.values(ROW_SAMPLES).map(({ quote }) => {
        const price = Number(quote.price) * (1 + (Math.random() - 0.5) * 0.004);
        return {
          ...quote,
          price: price.toFixed(2),
          ts: Date.now(),
          high24h: Math.max(price, Number(quote.high24h)).toFixed(2),
          low24h: Math.min(price, Number(quote.low24h)).toFixed(2),
        };
      });
      for (const quote of quotes) latest.set(quote.id, quote);
      market.store.apply(quotes, 'frame');
    },
    stop: stopBeating,
  };
}

export type GalleryMarket = ReturnType<typeof createGalleryMarket>;

const GalleryMarketContext = createContext<GalleryMarket | null>(null);

/** The gallery market's controls, for the sections inside `GalleryMarketProvider`. */
export function useGalleryMarket(): GalleryMarket {
  const gallery = use(GalleryMarketContext);
  if (!gallery) throw new Error('useGalleryMarket needs a GalleryMarketProvider');
  return gallery;
}

/** Runs the gallery's market for the sections inside it, live from the start. */
export function GalleryMarketProvider({ children }: { children: ReactNode }) {
  const [gallery] = useState(createGalleryMarket);
  // Runs after MarketProvider's own effect has started the market and opened its stream.
  useEffect(() => {
    // Standalone design samples read this isolated fake feed outside a screen viewport.
    const release = gallery.market.store.hold(
      ALL.filter((sample) => !MOVES_SAMPLES.includes(sample)).map(({ asset }) => asset.id),
    );
    gallery.goLive();
    return () => {
      release();
      gallery.stop();
    };
  }, [gallery]);
  return (
    <GalleryMarketContext value={gallery}>
      <MarketProvider market={gallery.market}>{children}</MarketProvider>
    </GalleryMarketContext>
  );
}

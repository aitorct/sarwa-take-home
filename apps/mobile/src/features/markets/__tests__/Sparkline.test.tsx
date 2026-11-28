import type { Quote, SampledSeries } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';
import { act, cleanup, render, screen } from '@testing-library/react-native';
import { useSyncExternalStore } from 'react';

import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';

import { marketsCatalogs } from '../index';
import { Sparkline } from '../sparkline/Sparkline';

// The line's tone comes from the formatted change, which reads the device's locale.
initI18n({ markets: marketsCatalogs });

const SERIES = fixtures.assetListItem.sparkline;

function quote(overrides: Partial<Quote> = {}): Quote {
  return { ...fixtures.quote, ts: Date.now(), ...overrides };
}

// The row's stock and series, which the test changes as a refetch or Legend List's recycling would.
let shown = { id: 'AAPL', series: SERIES };
const listeners = new Set<() => void>();

function show(next: { id: string; series: SampledSeries }) {
  shown = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function Row() {
  const { id, series } = useSyncExternalStore(subscribe, () => shown);
  return <Sparkline id={id} series={series} />;
}

async function mount() {
  shown = { id: 'AAPL', series: SERIES };
  const { market } = createTestMarket();
  await render(
    <MarketProvider market={market}>
      <Row />
    </MarketProvider>,
  );
  await act(async () =>
    market.store.apply([quote(), quote({ id: 'MSFT', price: '412.10' })], 'snapshot'),
  );
  return market;
}

/** The lines the canvas draws. */
function lines() {
  return screen.queryAllByTestId('skia-path', { includeHiddenElements: true });
}

/** Lets the cross-fade, `duration.standard`, run to its end. */
async function finishFade() {
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
}

describe('the sparkline', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(fixtures.FIXTURE_NOW);
  });

  afterEach(async () => {
    // Unmount while the fake timers still run, as the testing rule asks.
    await cleanup();
    jest.useRealTimers();
  });

  it('draws one line, and keeps one when a tick or the same series arrives', async () => {
    const market = await mount();
    expect(lines()).toHaveLength(1);

    await act(async () =>
      market.store.apply([quote({ ts: Date.now() + 1, price: '189.40' })], 'frame'),
    );
    await act(async () => show({ id: 'AAPL', series: SERIES }));
    expect(lines()).toHaveLength(1);
  });

  it('cross-fades a new series in over the old one, then drops the old', async () => {
    await mount();
    await act(async () =>
      show({ id: 'AAPL', series: { ...SERIES, points: ['188.00', '189.00'] } }),
    );
    expect(lines()).toHaveLength(2);

    await finishFade();
    expect(lines()).toHaveLength(1);
  });

  it('passes shared values only while it fades, so Skia starts no mapper for a tick', async () => {
    const market = await mount();
    const plain = () => lines().map((line) => typeof line.props.opacity);
    expect(plain()).toEqual(['number']);
    await act(async () =>
      market.store.apply([quote({ ts: Date.now() + 1, price: '189.40' })], 'frame'),
    );
    expect(plain()).toEqual(['number']);

    await act(async () =>
      show({ id: 'AAPL', series: { ...SERIES, points: ['188.00', '189.00'] } }),
    );
    expect(plain()).toEqual(['object', 'object']);
    await finishFade();
    expect(plain()).toEqual(['number']);
  });

  it('shows a recycled row’s new stock at once, never fading from the old stock’s line', async () => {
    await mount();
    // Mid-fade, as when a refetch lands during a fling.
    await act(async () => show({ id: 'AAPL', series: { ...SERIES, points: ['188.00'] } }));
    expect(lines()).toHaveLength(2);

    await act(async () => show({ id: 'MSFT', series: { ...SERIES, points: ['410.00'] } }));
    expect(lines()).toHaveLength(1);
    await finishFade();
    expect(lines()).toHaveLength(1);
  });

  it('draws nothing before the stock’s first quote', async () => {
    const { market } = createTestMarket();
    await render(
      <MarketProvider market={market}>
        <Sparkline id="NVDA" series={SERIES} />
      </MarketProvider>,
    );
    expect(lines()).toHaveLength(0);
  });
});

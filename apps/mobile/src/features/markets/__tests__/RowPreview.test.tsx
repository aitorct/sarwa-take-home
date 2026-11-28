import type { Quote } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';
import { act, cleanup, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { assetKeys } from '@/core/api';
import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { watchlistCatalogs, watchlistStore } from '@/features/watchlist';

import { marketsCatalogs } from '../index';
import { previewSize, RowPreview, type PreviewLayout } from '../preview/RowPreview';

initI18n({ markets: marketsCatalogs, watchlist: watchlistCatalogs });

const AAPL = { id: 'AAPL', name: 'Apple Inc.', symbol: 'AAPL', precision: 2 };
const DAY = 86_400_000;

function quote(price: string): Quote {
  return {
    ...fixtures.quote,
    id: 'AAPL',
    price,
    reference24h: price,
    low24h: price,
    high24h: price,
  };
}

async function mountPreview(layout: PreviewLayout, week?: string[], weekFails = false) {
  const test = createTestMarket(
    weekFails
      ? {
          responses: new Map([
            ['/assets/AAPL/history?range=1W', { status: 404, body: fixtures.apiError }],
          ]),
        }
      : undefined,
  );
  if (week) {
    test.market.queryClient.setQueryData(assetKeys.history('AAPL', '1W'), {
      id: 'AAPL',
      range: '1W',
      points: week.map((price, index) => ({
        ts: fixtures.FIXTURE_NOW - (week.length - index) * DAY,
        price,
      })),
    });
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MarketProvider market={test.market}>{children}</MarketProvider>
  );
  await render(<RowPreview asset={AAPL} layout={layout} />, { wrapper });
  await act(async () => test.market.store.apply([quote('190.00')], 'snapshot'));
  return test;
}

describe('RowPreview', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('shows the week’s change against its first point, labeled as the past week', async () => {
    await mountPreview('full', ['200.00', '195.00']);
    expect(screen.getByText('$190.00')).toBeOnTheScreen();
    expect(screen.getByText('▼ \u22125.00%')).toBeOnTheScreen();
    expect(screen.getByText('Past week')).toBeOnTheScreen();
    // A cached week shows at once, with no placeholder under a skeleton.
    expect(screen.queryByText('▲ +1.23%')).toBeNull();
  });

  it('keeps its size and shows a dash when the week fails while it’s open', async () => {
    // The server answers that it has no such week, which isn't retried.
    await mountPreview('full', undefined, true);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(100);
    });
    expect(screen.getByText('—')).toBeOnTheScreen();
    expect(screen.getByText('Past week')).toBeOnTheScreen();
  });

  it('reads as one element, with the week’s change in words', async () => {
    await mountPreview('full', ['180.00', '185.00']);
    const preview = screen.getByLabelText('Apple Inc., AAPL');
    expect(preview.props.accessibilityValue).toEqual({
      text: '$190.00, up 5.56% over the past week',
    });
  });

  it('keeps the period while the week loads, the change’s place held under its block', async () => {
    await mountPreview('full');
    expect(screen.getByText('Past week')).toBeOnTheScreen();
    // A one-digit change, formatted in the user's locale, holds the place under its block.
    expect(screen.getByText('▲ +1.23%')).toBeOnTheScreen();
    expect(screen.getByLabelText('Apple Inc., AAPL').props.accessibilityValue).toEqual({
      text: '$190.00',
    });
  });

  it('shows only its header when decided so at press-in, and speaks only what it shows', async () => {
    // The week is cached, as when it arrives after the connection returns while the preview is open.
    await mountPreview('header', ['180.00', '185.00']);
    expect(screen.getByText('$190.00')).toBeOnTheScreen();
    expect(screen.queryByText('Past week')).toBeNull();
    expect(screen.getByLabelText('Apple Inc., AAPL').props.accessibilityValue).toEqual({
      text: '$190.00',
    });
  });

  it.each(['full', 'header'] as const)(
    'marks a stale price with the clock after it, in the %s layout, keeping the price in place',
    async (layout) => {
      await mountPreview(layout, ['180.00', '185.00']);
      expect(screen.queryByTestId('stale-mark')).not.toBeOnTheScreen();
      const before = screen.getByText('$190.00').props.style;

      // The socket never becomes ready, so prices go stale after the grace period.
      await act(async () => {
        jest.advanceTimersByTime(4000);
      });
      expect(screen.getByTestId('stale-mark', { includeHiddenElements: true })).toBeOnTheScreen();
      // The price keeps its slot and size; only its tone changes.
      expect(screen.getByText('$190.00')).toHaveStyle({ fontSize: before.fontSize ?? 40 });
      expect(screen.getByLabelText('Apple Inc., AAPL').props.accessibilityValue.text).toContain(
        'may be out of date',
      );
    },
  );

  it('is 370 by 256 points, narrower on narrow screens and taller with larger text', () => {
    expect(previewSize({ width: 402, fontScale: 1 }, 'full')).toEqual({ width: 370, height: 256 });
    expect(previewSize({ width: 375, fontScale: 1 }, 'full')).toEqual({ width: 343, height: 256 });
    expect(previewSize({ width: 402, fontScale: 3 }, 'full').height).toBe(291);
    expect(previewSize({ width: 402, fontScale: 1 }, 'header').height).toBe(124);
  });

  it('leads with the symbol and the watched star over the name, as the row does', async () => {
    watchlistStore.setState({ ids: ['AAPL'] });
    await mountPreview('full', ['180.00', '185.00']);
    // The row's own identity: the symbol in row-symbol, the name in row-name below it.
    expect(screen.getByText('AAPL')).toHaveStyle({ fontSize: 15, fontWeight: '600' });
    expect(screen.getByText('Apple Inc.')).toHaveStyle({ fontSize: 12 });
    expect(screen.getByTestId('watched-star', { includeHiddenElements: true })).toBeTruthy();
    watchlistStore.setState({ ids: [] });
  });
});

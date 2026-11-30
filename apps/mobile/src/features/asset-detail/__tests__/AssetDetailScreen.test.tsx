import type { AssetListItem } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';
import { router, Stack } from 'expo-router';
import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { watchlistCatalogs, watchlistStore } from '@/features/watchlist';

import { AssetDetailScreen } from '../AssetDetailScreen';
import { assetDetailCatalogs } from '../index';

initI18n({ 'asset-detail': assetDetailCatalogs, watchlist: watchlistCatalogs });

// Expo UI's controls are native views, which Jest renders as empty placeholders, so the app's
// wrappers become plain pressables with the same labels and handlers.
jest.mock('@/ui/native', () => {
  const { createElement, Fragment } = jest.requireActual('react');
  const { Pressable, Text } = jest.requireActual('react-native');
  return {
    Button: ({ label, onPress }: { label: string; onPress: () => void }) =>
      createElement(
        Pressable,
        { accessibilityRole: 'button', onPress },
        createElement(Text, null, label),
      ),
    RangeSelector: ({
      options,
      onChange,
    }: {
      options: { key: string; spokenLabel: string }[];
      onChange: (key: string) => void;
    }) =>
      createElement(
        Fragment,
        null,
        options.map((option) =>
          createElement(Pressable, {
            key: option.key,
            accessibilityRole: 'button',
            accessibilityLabel: option.spokenLabel,
            onPress: () => onChange(option.key),
          }),
        ),
      ),
  };
});

const AAPL: AssetListItem = { ...fixtures.assetListItem, quote: { ...fixtures.quote } };
const FAILURE = { status: 500, body: fixtures.apiError };
const NOT_FOUND = { status: 404, body: fixtures.apiError };

type Setup = ReturnType<typeof createTestMarket>;

function responses(overrides: Record<string, unknown> = {}) {
  return new Map<string, unknown>(
    Object.entries({
      '/assets': fixtures.assetListResponse,
      '/assets/AAPL': fixtures.assetDetail,
      '/assets/AAPL/history?range=1D': fixtures.historyResponse,
      ...overrides,
    }),
  );
}

async function mount(setup: Setup, url = '/asset/AAPL') {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <MarketProvider market={setup.market}>{children}</MarketProvider>
    </GestureHandlerRootView>
  );
  await renderRouter(
    {
      _layout: () => <Stack />,
      index: () => <Text>Stocks</Text>,
      'asset/[id]': AssetDetailScreen,
    },
    { initialUrl: url, wrapper },
  );
}

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** Makes the stream live, so failed requests count as failures while connected. */
async function goLive(setup: Setup) {
  await act(async () => {
    setup.sockets.latest().open();
    setup.sockets.latest().receive({ v: 1, type: 'heartbeat', ts: Date.now() });
    setup.sockets.latest().receive({ v: 1, type: 'snapshot', quotes: [AAPL.quote] });
  });
}

/** Lets `ms` pass with the server's heartbeat every second, so the stream stays live. */
async function waitLive(setup: Setup, ms: number) {
  for (let elapsed = 0; elapsed < ms; elapsed += 1000) {
    await act(async () => {
      setup.sockets.latest().receive({ v: 1, type: 'heartbeat', ts: Date.now() });
      await jest.advanceTimersByTimeAsync(1000);
    });
  }
}

/** The header block, which speaks as one element. */
function header() {
  return screen.getByLabelText(/^Apple Inc\., Technology/);
}

describe('the detail screen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(fixtures.FIXTURE_NOW);
    watchlistStore.setState({ ids: [] });
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('shows the header and tiles from the list cache, with the row’s 24-hour change', async () => {
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    // The list is cached, as when the stock is opened from a row.
    await act(async () => {
      await setup.market.queryClient.prefetchQuery({
        queryKey: ['assets', 'list'],
        queryFn: () => [{ ...fixtures.assetListItem }].map(({ quote: _q, ...asset }) => asset),
      });
      setup.market.store.apply([AAPL.quote], 'rest');
    });
    await mount(setup);

    // 189.23 against the 24-hour reference 187.50, as the row shows it.
    expect(header()).toHaveAccessibleName(
      'Apple Inc., Technology, $189.23, up $1.73, 0.92%, past 24 hours',
    );
    expect(screen.getByLabelText('24-hour low, $186.95')).toBeOnTheScreen();
    expect(screen.getByLabelText('24-hour high, $190.10')).toBeOnTheScreen();
    expect(screen.getByLabelText('Market cap, $2.81T')).toBeOnTheScreen();

    await wait(1000);
    expect(screen.getByText(fixtures.assetDetail.description)).toBeOnTheScreen();
  });

  it('names the stock alone when the app doesn’t know its sector', async () => {
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    await act(async () => {
      await setup.market.queryClient.prefetchQuery({
        queryKey: ['assets', 'list'],
        queryFn: () =>
          [{ ...fixtures.assetListItem, sector: 'quantum' }].map(
            ({ quote: _q, ...asset }) => asset,
          ),
      });
      setup.market.store.apply([AAPL.quote], 'rest');
    });
    await mount(setup);
    expect(screen.getByLabelText(/^Apple Inc\., \$189\.23, up/)).toBeOnTheScreen();
    expect(screen.queryByText(/^Apple Inc\. ·/, { includeHiddenElements: true })).toBeNull();
  });

  it('extends the high when a live price passes it', async () => {
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    await mount(setup);
    await wait(1000);
    await act(async () =>
      setup.market.store.apply([{ ...AAPL.quote, ts: Date.now() + 1, price: '191.00' }], 'frame'),
    );
    expect(screen.getByLabelText('24-hour high, $191.00')).toBeOnTheScreen();
  });

  it('reads the live price in the chart summary, though the chart stays still', async () => {
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    await mount(setup);
    await wait(1000);
    await act(async () =>
      setup.market.store.apply([{ ...AAPL.quote, ts: Date.now() + 1, price: '188.00' }], 'frame'),
    );
    // The header's live price and 24-hour change, not the chart's last point.
    expect(screen.getByRole('adjustable')).toHaveAccessibilityValue({
      text: 'Started at $187.50, now $188.00, up 0.27%. Low $186.95, high $190.10.',
    });
  });

  it('starts afresh when the screen is reused for another stock, as a preloaded preview is', async () => {
    const MSFT: AssetListItem = {
      ...fixtures.assetListItem,
      id: 'MSFT',
      symbol: 'MSFT',
      name: 'Microsoft Corp.',
      quote: { ...fixtures.quote, id: 'MSFT' },
    };
    // Microsoft's history isn't answered, so its chart can only be loading.
    const setup = createTestMarket({
      responses: responses({
        '/assets': { assets: [AAPL, MSFT] },
        '/assets/MSFT': {
          ...fixtures.assetDetail,
          id: 'MSFT',
          symbol: 'MSFT',
          name: 'Microsoft Corp.',
          quote: MSFT.quote,
        },
      }) as Map<string, never>,
    });
    await mount(setup);
    await wait(1000);
    expect(screen.getByRole('adjustable')).toHaveAccessibilityValue({
      text: 'Started at $187.50, now $189.23, up 0.92%. Low $186.95, high $190.10.',
    });
    expect(screen.getByText(/^H \$/, { includeHiddenElements: true })).toBeOnTheScreen();

    await act(async () => router.setParams({ id: 'MSFT' }));
    await wait(100);
    // Apple's line never draws on Microsoft's screen, not even dimmed: the chart waits for
    // Microsoft's history, so neither a line nor its high and low labels show.
    expect(screen.queryByText(/^H \$/, { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByRole('adjustable')).toBeNull();
    expect(screen.getByLabelText(/^Microsoft Corp\., Technology/)).toBeOnTheScreen();
  });

  it('opens Stocks for an id the cached list lacks', async () => {
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    await mount(setup, '/asset/NOPE');
    await wait(1000);
    expect(screen.getByText('Stocks')).toBeOnTheScreen();
  });

  it('opens Stocks when the detail answers not found', async () => {
    const setup = createTestMarket({
      responses: responses({ '/assets': FAILURE, '/assets/NOPE': NOT_FOUND }) as Map<string, never>,
    });
    await mount(setup, '/asset/NOPE');
    await goLive(setup);
    await waitLive(setup, 2000);
    expect(screen.getByText('Stocks')).toBeOnTheScreen();
  });

  it('shows the full-screen error only when nothing cached names the stock', async () => {
    const setup = createTestMarket({
      responses: responses({ '/assets': FAILURE, '/assets/AAPL': FAILURE }) as Map<string, never>,
    });
    await mount(setup);
    await goLive(setup);
    await waitLive(setup, 12_000);
    expect(screen.getByText("Couldn't load this stock")).toBeOnTheScreen();

    setup.responses.set('/assets/AAPL', fixtures.assetDetail);
    await act(async () => fireEvent.press(screen.getByText('Try again')));
    await waitLive(setup, 2000);
    expect(header()).toBeOnTheScreen();
  });

  it('shows About’s error with the list cached, and keeps everything else', async () => {
    const setup = createTestMarket({
      responses: responses({ '/assets/AAPL': FAILURE }) as Map<string, never>,
    });
    await mount(setup);
    await goLive(setup);
    await waitLive(setup, 12_000);
    expect(screen.getByText("Couldn't load the details")).toBeOnTheScreen();
    expect(header()).toBeOnTheScreen();

    setup.responses.set('/assets/AAPL', fixtures.assetDetail);
    await act(async () => fireEvent.press(screen.getByText('Try again')));
    await waitLive(setup, 2000);
    expect(screen.getByText(fixtures.assetDetail.description)).toBeOnTheScreen();
  });

  it('says the price may be out of date while stale, with when it last changed', async () => {
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    await mount(setup);
    await goLive(setup);
    await waitLive(setup, 1000);
    // The stream goes quiet past the grace period and the capsule's dwell.
    await act(async () => {
      await jest.advanceTimersByTimeAsync(8000);
    });
    expect(header()).toHaveAccessibleName(/, may be out of date$/);
    expect(screen.getByText(/^Last updated /, { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('keeps the previous range in the header for 300 ms, then the new period with a dash', async () => {
    // 1W has no response, so it stays loading.
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    await mount(setup);
    await wait(1000);
    await act(async () => fireEvent.press(screen.getByLabelText('1 week')));
    await wait(200);
    expect(header()).toHaveAccessibleName(/, up \$1\.73, 0\.92%, past 24 hours/);
    await wait(600);
    expect(
      screen.getByLabelText(/^Apple Inc\., Technology, \$189\.23, past week/),
    ).toBeOnTheScreen();
  });

  it('holds the stock on the stream while the screen shows', async () => {
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    await mount(setup);
    expect(setup.market.store.heldIds()).toEqual([]);
    await wait(1000);
    expect(setup.market.store.heldIds()).toEqual(['AAPL']);
  });

  it('makes the chart one adjustable element that steps through 12 points and returns to live', async () => {
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    await mount(setup);
    await wait(1000);
    const chart = screen.getByRole('adjustable');
    expect(chart).toHaveAccessibleName('Price chart, past 24 hours');
    // The low and high are the labels' and the tiles' 24-hour values, not the drawn points'.
    expect(chart).toHaveAccessibilityValue({
      text: 'Started at $187.50, now $189.23, up 0.92%. Low $186.95, high $190.10.',
    });

    // From the latest point, one step back lands on the point before it, and the header follows.
    await act(async () =>
      fireEvent(chart, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } }),
    );
    expect(screen.getByRole('adjustable').props.accessibilityValue.text).toMatch(/^\S.*, \$/);
    // The 3-point history fills to 240 points, so the step before the latest point is the high.
    expect(screen.getByLabelText(/: Apple Inc\., Technology, /)).toHaveAccessibleName(
      '19:00: Apple Inc., Technology, $190.10, up 1.39%',
    );

    // Three seconds after the last adjustment, the header shows the live price again. The stream
    // never connects here, so the price is also marked stale by then.
    await wait(3000);
    expect(header()).toHaveAccessibleName(
      /^Apple Inc\., Technology, \$189\.23, up \$1\.73, 0\.92%, past 24 hours/,
    );
  });

  it('restarts the 3-second hold with every adjustment, even one that stays on the first step', async () => {
    const setup = createTestMarket({ responses: responses() as Map<string, never> });
    await mount(setup);
    await wait(1000);
    const decrement = () =>
      act(async () =>
        fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
          nativeEvent: { actionName: 'decrement' },
        }),
      );
    // Eleven steps back reach the first of the 12 points.
    for (let step = 0; step < 11; step += 1) await decrement();
    await wait(2000);
    await decrement();
    await wait(2000);
    expect(screen.getByLabelText(/: Apple Inc\., Technology, /)).toBeOnTheScreen();
    await wait(1500);
    expect(header()).toBeOnTheScreen();
  });
});

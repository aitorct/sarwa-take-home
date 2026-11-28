import type { Quote } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';
import {
  act,
  cleanup,
  fireEvent,
  isHiddenFromAccessibility,
  renderRouter,
  screen,
} from 'expo-router/testing-library';
import { Profiler, useSyncExternalStore, type ReactNode } from 'react';
import { AccessibilityInfo, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { TestInstance } from 'test-renderer';

import { assetKeys, type ListedAsset } from '@/core/api';
import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { assetDetailCatalogs, PriceHeader, useScrubStore } from '@/features/asset-detail';
import { HeaderStar, watchlistCatalogs, watchlistStore } from '@/features/watchlist';

import { marketsCatalogs } from '../index';
import { RowPreview } from '../preview/RowPreview';
import { StockRow } from '../row/StockRow';

initI18n({
  markets: marketsCatalogs,
  watchlist: watchlistCatalogs,
  'asset-detail': assetDetailCatalogs,
});

const { quote: _quote, ...apple } = fixtures.assetListItem;
const AAPL: ListedAsset = apple;
const BRKB: ListedAsset = { ...apple, id: 'BRK-B', symbol: 'BRK.B', name: 'Berkshire Hathaway' };
const POSITION = { first: true, last: true };

function quote(overrides: Partial<Quote> = {}): Quote {
  return { ...fixtures.quote, ts: Date.now(), ...overrides };
}

/** Elements a screen reader stops on: those marked accessible, and texts outside them. */
function accessibilityElements(
  instance: TestInstance | null,
  inAccessible = false,
): TestInstance[] {
  if (!instance || isHiddenFromAccessibility(instance)) return [];
  const accessible = instance.props.accessible === true;
  const own = accessible || (!inAccessible && instance.type === 'Text') ? [instance] : [];
  const children = instance.children.flatMap((child) =>
    typeof child === 'string' ? [] : accessibilityElements(child, inAccessible || accessible),
  );
  return [...own, ...children];
}

// The asset the recycled row shows, which the test changes, as Legend List does when it recycles
// a cell.
let shown = AAPL;
const shownListeners = new Set<() => void>();

function showAsset(asset: ListedAsset) {
  shown = asset;
  for (const listener of shownListeners) listener();
}

function subscribeShown(listener: () => void) {
  shownListeners.add(listener);
  return () => {
    shownListeners.delete(listener);
  };
}

function RecycledRow() {
  const asset = useSyncExternalStore(subscribeShown, () => shown);
  return <StockRow asset={asset} position={POSITION} />;
}

// The same stock as Stocks, the Watchlist, the iOS long-press preview and the detail screen render
// it, for the same-commit test. The Watchlist's row is `StockRow` inside its card, with the remove
// swipe; the preview renders on its own, since Link.Preview renders nothing until the system opens
// it. The detail header shows the week, as the preview does, from the same first point, and its
// star is Android's, since iOS's is the system's bar button.
function SameStockTwice() {
  const scrub = useScrubStore();
  return (
    <>
      <StockRow asset={AAPL} position={POSITION} />
      <StockRow asset={AAPL} position={{ ...POSITION, inCard: true }} variant="remove" />
      <RowPreview asset={AAPL} layout="full" />
      <PriceHeader
        asset={{ id: AAPL.id, name: AAPL.name, sector: undefined, precision: AAPL.precision }}
        range="1W"
        base="180.00"
        unavailable={false}
        scrub={scrub}
      />
      <HeaderStar id={AAPL.id} name={AAPL.name} />
    </>
  );
}

async function mountRow(asset: ListedAsset = AAPL, Screen: () => ReactNode = RecycledRow) {
  shown = asset;
  const test = createTestMarket();
  const commits: string[] = [];
  // The root layout's providers: the gesture root and the market.
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <MarketProvider market={test.market}>
        <Profiler id="row" onRender={(_id, phase) => commits.push(phase)}>
          {children}
        </Profiler>
      </MarketProvider>
    </GestureHandlerRootView>
  );
  await renderRouter(
    {
      index: () => <Screen />,
      'asset/[id]': () => <Text>Detail</Text>,
    },
    { initialUrl: '/', wrapper },
  );
  return { ...test, commits };
}

function row() {
  return screen.getByRole('button');
}

describe('the stock row', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(fixtures.FIXTURE_NOW);
    watchlistStore.setState({ ids: [] });
  });

  afterEach(async () => {
    // Unmount while the fake timers still run, as the testing rule asks.
    await cleanup();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('shows the name, symbol, price and change on the first render with a quote', async () => {
    const { market } = await mountRow();
    await act(async () => market.store.apply([quote()], 'snapshot'));
    expect(screen.getByText('AAPL')).toBeOnTheScreen();
    expect(screen.getByText('Apple Inc.')).toBeOnTheScreen();
    expect(screen.getByText('$189.23')).toBeOnTheScreen();
    // 189.23 against 187.50 is up 0.92%.
    expect(screen.getByText('▲ +0.92%')).toBeOnTheScreen();
  });

  it('updates the price and change on a tick, and renders nothing on a volume-only tick', async () => {
    const { market, commits } = await mountRow();
    await act(async () => market.store.apply([quote()], 'snapshot'));
    const before = commits.length;

    await act(async () =>
      market.store.apply([quote({ ts: Date.now() + 1, volume24h: 50_000_000 })], 'frame'),
    );
    expect(commits.length).toBe(before);

    await act(async () =>
      market.store.apply([quote({ ts: Date.now() + 2, price: '186.00' })], 'frame'),
    );
    expect(commits.length).toBe(before + 1);
    expect(screen.getByText('$186.00')).toBeOnTheScreen();
    expect(screen.getByText('▼ \u22120.80%')).toBeOnTheScreen();
  });

  it('shows a recycled row’s new asset in its first render', async () => {
    const { market, commits } = await mountRow();
    await act(async () =>
      market.store.apply([quote(), quote({ id: 'BRK-B', price: '512.40' })], 'snapshot'),
    );
    const before = commits.length;

    await act(async () => showAsset(BRKB));
    expect(commits.length).toBe(before + 1);
    expect(screen.getByText('BRK.B')).toBeOnTheScreen();
    expect(screen.getByText('$512.40')).toBeOnTheScreen();
    expect(screen.queryByText('AAPL')).not.toBeOnTheScreen();
    expect(row()).toHaveAccessibleName('Berkshire Hathaway, BRK.B');
  });

  it('is exactly one accessible element, with the label, the value in words and the action', async () => {
    const { market } = await mountRow();
    await act(async () => market.store.apply([quote()], 'snapshot'));

    expect(accessibilityElements(screen.root)).toEqual([row()]);
    expect(row()).toHaveAccessibleName('Apple Inc., AAPL');
    expect(row()).toHaveAccessibilityValue({ text: '$189.23, up 0.92% over 24 hours' });
    expect(row().props.accessibilityActions).toEqual([
      { name: 'toggleWatch', label: 'Add to Watchlist' },
    ]);
  });

  it('says a fall without its sign, and no change as unchanged', async () => {
    const { market } = await mountRow();
    await act(async () => market.store.apply([quote({ price: '186.00' })], 'snapshot'));
    expect(row()).toHaveAccessibilityValue({ text: '$186.00, down 0.80% over 24 hours' });

    await act(async () =>
      market.store.apply([quote({ ts: Date.now() + 1, price: '187.50' })], 'frame'),
    );
    expect(row()).toHaveAccessibilityValue({ text: '$187.50, unchanged over 24 hours' });
    expect(screen.getByText('0.00%')).toBeOnTheScreen();
  });

  it('toggles the watchlist from the action, announcing the change', async () => {
    // Queued on iOS, so the confirmation is spoken in full.
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
    const { market } = await mountRow();
    await act(async () => market.store.apply([quote()], 'snapshot'));

    await act(async () =>
      fireEvent(row(), 'accessibilityAction', { nativeEvent: { actionName: 'toggleWatch' } }),
    );
    expect(watchlistStore.getState().ids).toEqual(['AAPL']);
    expect(announce).toHaveBeenLastCalledWith('Added to Watchlist', { queue: true });
    expect(row()).toHaveAccessibilityValue({
      text: '$189.23, up 0.92% over 24 hours, on your Watchlist',
    });
    expect(row().props.accessibilityActions).toEqual([
      { name: 'toggleWatch', label: 'Remove from Watchlist' },
    ]);

    await act(async () =>
      fireEvent(row(), 'accessibilityAction', { nativeEvent: { actionName: 'toggleWatch' } }),
    );
    expect(watchlistStore.getState().ids).toEqual([]);
    expect(announce).toHaveBeenLastCalledWith('Removed from Watchlist', { queue: true });
  });

  it('says a stale price may be out of date, and marks it with the clock', async () => {
    const { market } = await mountRow();
    await act(async () => market.store.apply([quote()], 'snapshot'));
    expect(screen.queryByTestId('stale-mark')).not.toBeOnTheScreen();

    // The socket never becomes ready, so prices go stale after the grace period.
    await act(async () => {
      jest.advanceTimersByTime(4000);
    });
    expect(row()).toHaveAccessibilityValue({
      text: '$189.23, up 0.92% over 24 hours, may be out of date',
    });
    expect(screen.getByTestId('stale-mark', { includeHiddenElements: true })).toBeOnTheScreen();
    // The change keeps its sign and arrow.
    expect(screen.getByText('▲ +0.92%')).toBeOnTheScreen();
  });

  // docs/design/ux-foundations.md, section 5.1: every place a stock shows changes in the same
  // commit, each with its own change: the rows the day's, the preview and the detail header on 1W
  // the week's, from the same first point.
  it('shows a tick and a star in every place one stock shows, in the same commit', async () => {
    const { market, commits } = await mountRow(AAPL, SameStockTwice);
    // The week starts at 180.00, so the preview's and the header's change follow the live price.
    await act(async () => {
      market.queryClient.setQueryData(assetKeys.history('AAPL', '1W'), {
        id: 'AAPL',
        range: '1W',
        points: [
          { ts: fixtures.FIXTURE_NOW - 7 * 86_400_000, price: '180.00' },
          { ts: fixtures.FIXTURE_NOW - 3_600_000, price: '185.00' },
        ],
      });
      market.store.apply([quote()], 'snapshot');
    });
    const beforeTick = commits.length;

    await act(async () =>
      market.store.apply([quote({ ts: Date.now() + 1, price: '186.00' })], 'frame'),
    );
    expect(commits.length).toBe(beforeTick + 1);
    expect(screen.getAllByText('$186.00')).toHaveLength(3);
    expect(screen.getAllByText('▼ \u22120.80%')).toHaveLength(2);
    expect(screen.getByText('▲ +3.33%')).toBeOnTheScreen();
    // The header's price rolls its digits, so it's found by its label, and its parts are hidden
    // because the header speaks as one element.
    expect(screen.getByLabelText('$186.00', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(
      screen.getByText(/\+\$6\.00.*\(\+3\.33%\)$/, { includeHiddenElements: true }),
    ).toBeOnTheScreen();

    const beforeStar = commits.length;
    expect(screen.getByLabelText('Add Apple Inc. to Watchlist')).toBeOnTheScreen();
    const [first] = screen.getAllByRole('button');
    await act(async () =>
      fireEvent(first!, 'accessibilityAction', { nativeEvent: { actionName: 'toggleWatch' } }),
    );
    expect(commits.length).toBe(beforeStar + 1);
    expect(screen.getAllByTestId('watched-star', { includeHiddenElements: true })).toHaveLength(3);
    expect(screen.getByLabelText('Remove Apple Inc. from Watchlist')).toBeOnTheScreen();
  });

  it('opens the stock’s detail by its id when pressed', async () => {
    const { market } = await mountRow(BRKB);
    await act(async () => market.store.apply([quote({ id: 'BRK-B' })], 'snapshot'));

    await act(async () => fireEvent.press(row()));
    expect(screen).toHavePathname('/asset/BRK-B');
  });
});

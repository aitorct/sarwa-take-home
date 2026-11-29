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
import { Profiler, type ReactNode } from 'react';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { TestInstance } from 'test-renderer';

import type { ListedAsset } from '@/core/api';
import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { watchlistCatalogs, watchlistStore } from '@/features/watchlist';

import { marketsCatalogs } from '../index';
import { RowMenuProvider } from '../menu/RowMenuProvider';
import { BiggestMoves } from '../moves/BiggestMoves';
import type { RowLayout } from '../row/layout';
import { StockRow } from '../row/StockRow';

initI18n({ markets: marketsCatalogs, watchlist: watchlistCatalogs });

const { quote: _quote, ...base } = fixtures.assetListItem;
const asset = (id: string, name: string): ListedAsset => ({ ...base, id, symbol: id, name });
const ASSETS = [
  asset('TSLA', 'Tesla Inc.'),
  asset('LLY', 'Eli Lilly and Co.'),
  asset('KO', 'The Coca-Cola Co.'),
];

const LAYOUT: RowLayout = {
  textScale: 1,
  placeholder: { price: '$888.88', spare: '$8,888.88', change: '▲ +88.88%' },
  priceWidth: { live: 80, stale: 95 },
  sparkline: { visible: true, gapAfter: 12 },
  tiles: 'sparkline',
};

/** A quote at `price` against a reference of 100, so the price reads as the change. */
function quote(id: string, price: string, ts = Date.now()): Quote {
  return {
    ...fixtures.quote,
    id,
    price,
    ts,
    reference24h: '100.00',
    low24h: '90.00',
    high24h: '110.00',
  };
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

async function mount(content: ReactNode) {
  const test = createTestMarket();
  const commits: string[] = [];
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <MarketProvider market={test.market}>
        <Profiler id="card" onRender={(_id, phase) => commits.push(phase)}>
          <RowMenuProvider>{children}</RowMenuProvider>
        </Profiler>
      </MarketProvider>
    </GestureHandlerRootView>
  );
  await renderRouter(
    { index: () => <>{content}</>, 'asset/[id]': () => <Text>Detail</Text> },
    { initialUrl: '/', wrapper },
  );
  const socket = test.sockets.latest();
  await act(async () => {
    socket.open();
    socket.receive({ v: 1, type: 'heartbeat', ts: Date.now(), topics: ['biggest_moves'] });
  });
  const rank = (rise: string | null, fall: string | null, kind = 'snapshot') => {
    const sub = socket.sent.find((m) => m.type === 'subscribe_biggest_moves')!;
    socket.receive({ v: 1, type: 'biggest_moves', requestId: sub.requestId, kind, rise, fall });
  };
  const confirm = () => {
    jest.advanceTimersByTime(250);
    for (const msg of socket.sent)
      if (msg.type === 'subscribe') {
        socket.receive({
          v: 1,
          type: 'snapshot',
          requestId: msg.requestId,
          quotes: msg.ids.map((id) => quote(id, test.market.store.getHeadline(id)!.price)),
        });
      }
  };
  return { ...test, commits, rank, confirm };
}

const tile = (name: RegExp) => screen.getByRole('button', { name });

describe('the Biggest moves card', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(fixtures.FIXTURE_NOW);
    watchlistStore.setState({ ids: [] });
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('shows the biggest rise and fall, each one button, under one heading', async () => {
    const { rank, confirm, market } = await mount(<BiggestMoves assets={ASSETS} layout={LAYOUT} />);
    await act(async () => rank('TSLA', 'LLY'));
    await act(async () =>
      market.store.apply(
        [quote('TSLA', '103.15'), quote('LLY', '97.92'), quote('KO', '100.40')],
        'snapshot',
      ),
    );
    await act(async () => confirm());
    expect(screen.getByRole('header')).toHaveAccessibleName('Biggest moves, past 24 hours');
    expect(tile(/^Biggest rise/)).toHaveAccessibleName('Biggest rise, Tesla Inc., TSLA');
    expect(tile(/^Biggest rise/)).toHaveAccessibilityValue({ text: 'up 3.15% over 24 hours' });
    expect(tile(/^Biggest fall/)).toHaveAccessibleName('Biggest fall, Eli Lilly and Co., LLY');
    expect(tile(/^Biggest fall/)).toHaveAccessibilityValue({ text: 'down 2.08% over 24 hours' });
    expect(screen.getByText('▲ +3.15%')).toBeOnTheScreen();
    expect(screen.getByText('▼ −2.08%')).toBeOnTheScreen();
    // Each tile shows its company's logo, as the rows do, which the accessible elements below leave out.
    expect(screen.getByTestId('logo-TSLA-image', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('logo-LLY-image', { includeHiddenElements: true })).toBeTruthy();
    expect(accessibilityElements(screen.root)).toEqual([
      screen.getByRole('header'),
      tile(/^Biggest rise/),
      tile(/^Biggest fall/),
    ]);
    expect(tile(/^Biggest rise/).props.accessibilityActions).toEqual([
      { name: 'toggleWatch', label: 'Add to Watchlist' },
    ]);
  });

  it('shows a message, not a button, on a side with no stock', async () => {
    const { rank, market } = await mount(<BiggestMoves assets={ASSETS} layout={LAYOUT} />);
    await act(async () => rank(null, 'LLY'));
    await act(async () =>
      market.store.apply(
        [quote('TSLA', '99.00'), quote('LLY', '97.92'), quote('KO', '100.00')],
        'snapshot',
      ),
    );
    expect(screen.getByText('No rises')).toBeOnTheScreen();
    expect(screen.getByLabelText('Biggest rise, No rises')).toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('keeps a pressed tile’s stock until it’s let go', async () => {
    const { rank, market } = await mount(<BiggestMoves assets={ASSETS} layout={LAYOUT} />);
    await act(async () => rank('TSLA', 'LLY'));
    await act(async () =>
      market.store.apply([quote('TSLA', '103.15'), quote('LLY', '97.92')], 'snapshot'),
    );
    await fireEvent(tile(/^Biggest rise/), 'pressIn');
    // A snapshot hands the tile to KO at once, but the pressed tile keeps TSLA.
    await act(async () => market.store.apply([quote('KO', '105.00')], 'snapshot'));
    await act(async () => rank('KO', 'LLY'));
    expect(tile(/^Biggest rise/)).toHaveAccessibleName('Biggest rise, Tesla Inc., TSLA');
    await fireEvent(tile(/^Biggest rise/), 'pressOut');
    expect(tile(/^Biggest rise/)).toHaveAccessibleName('Biggest rise, The Coca-Cola Co., KO');
  });

  it('keeps a pressed tile and its quote while the new leader lacks metadata', async () => {
    const { rank, market } = await mount(<BiggestMoves assets={ASSETS} layout={LAYOUT} />);
    await act(async () => rank('TSLA', 'LLY'));
    await fireEvent(tile(/^Biggest rise/), 'pressIn');
    await act(async () => rank('MISSING', 'LLY', 'update'));
    expect(tile(/^Biggest rise/)).toHaveAccessibleName('Biggest rise, Tesla Inc., TSLA');
    expect(market.store.heldIds()).toContain('TSLA');
    await fireEvent(tile(/^Biggest rise/), 'pressOut');
    expect(screen.queryByRole('button', { name: /^Biggest rise/ })).toBeNull();
    expect(market.store.heldIds()).toEqual(['LLY']);
  });

  it('hands a tile to a new leader after the hold, with the fade', async () => {
    const { rank, market } = await mount(<BiggestMoves assets={ASSETS} layout={LAYOUT} />);
    await act(async () => rank('TSLA', 'LLY'));
    await act(async () =>
      market.store.apply([quote('TSLA', '103.15'), quote('KO', '100.40')], 'snapshot'),
    );
    await act(async () => market.store.apply([quote('KO', '104.00')], 'frame'));
    await act(async () => rank('KO', 'LLY', 'update'));
    expect(tile(/^Biggest rise/)).toHaveAccessibleName('Biggest rise, The Coca-Cola Co., KO');
    // Reanimated's test mock never reports the fade's end, so the fallback drops the outgoing
    // stock.
    expect(screen.getByText('TSLA')).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(1000));
    expect(screen.queryByText('TSLA')).not.toBeOnTheScreen();
  });

  it('shows its header and labels while the list loads, hidden from screen readers', async () => {
    await mount(<BiggestMoves assets={undefined} layout={LAYOUT} />);
    expect(screen.getByText('Biggest moves', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('Biggest rise', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByRole('header')).not.toBeOnTheScreen();
  });

  it('isn’t shown with fewer than two stocks', async () => {
    await mount(<BiggestMoves assets={ASSETS.slice(0, 1)} layout={LAYOUT} />);
    expect(screen.queryByText('Biggest moves')).not.toBeOnTheScreen();
  });

  it('draws a tile’s sparkline as its row’s: the same line in the same color, live and stale', async () => {
    const { rank, confirm, market, sockets } = await mount(
      <>
        <StockRow asset={ASSETS[0]!} position={{ first: true, last: true }} />
        <BiggestMoves assets={ASSETS} layout={LAYOUT} />
      </>,
    );
    // The connection opens, so prices are live, and a snapshot arrives.
    await act(async () => rank('TSLA', 'LLY'));
    await act(async () => {
      sockets.latest().open();
      market.store.apply([quote('TSLA', '103.15'), quote('LLY', '97.92')], 'snapshot');
    });
    await act(async () => confirm());
    // The row's line, then the rise tile's, then the fall tile's.
    const lines = () => screen.getAllByTestId('skia-path', { includeHiddenElements: true });
    const [row, rise] = lines();
    expect(rise!.props.path.commands.length).toBeGreaterThan(1);
    expect(rise!.props.path).toEqual(row!.props.path);
    expect(rise!.props.color).toBe(row!.props.color);
    // The elements are live, so the live color is read now.
    const live: unknown = row!.props.color;
    // The connection drops, so prices go stale after the grace period.
    await act(async () => {
      sockets.latest().drop();
      jest.advanceTimersByTime(4000);
    });
    const [staleRow, staleRise] = lines();
    expect(staleRise!.props.color).toBe(staleRow!.props.color);
    expect(staleRise!.props.color).not.toBe(live);
  });

  it('shows a tick in the row and the tile in the same commit', async () => {
    const { rank, market, commits } = await mount(
      <>
        <StockRow asset={ASSETS[0]!} position={{ first: true, last: true }} />
        <BiggestMoves assets={ASSETS} layout={LAYOUT} />
      </>,
    );
    await act(async () => rank('TSLA', 'LLY'));
    await act(async () =>
      market.store.apply([quote('TSLA', '103.15'), quote('LLY', '97.92')], 'snapshot'),
    );
    const before = commits.length;
    await act(async () => market.store.apply([quote('TSLA', '103.40', Date.now() + 1)], 'frame'));
    expect(screen.getAllByText('▲ +3.40%')).toHaveLength(2);
    expect(commits.length).toBe(before + 1);
  });
});

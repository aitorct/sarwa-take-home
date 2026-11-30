import type { AssetListItem, Quote } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';
import { router, Stack, Tabs } from 'expo-router';
import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Platform, Text, View, type HostInstance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { watchlistCatalogs, watchlistStore } from '@/features/watchlist';
import { SWIPE } from '@/ui/gestures';
import type { RowMenuProps } from '@/ui/native';

import { marketsCatalogs } from '../index';
import { menuCloseMs } from '../menu/menuClose';
import { WatchlistScreen } from '../WatchlistScreen';
import { Viewport } from '../viewport';

initI18n({ markets: marketsCatalogs, watchlist: watchlistCatalogs });

// Jest runs no native layout, so a slot's height is measured as a row's would be on device, and
// the slot closes through Reanimated's timers as it would there.
jest.mock('../watchlist/measureSlot', () => ({ measureSlot: () => 64 }));

// Expo UI's views are native, which Jest renders as empty placeholders: the button becomes a plain
// pressable with the same label, and the Android menu a stand-in that records what it shows.
let mockMenu: RowMenuProps | undefined;
jest.mock('@/ui/native', () => {
  const { createElement } = jest.requireActual('react');
  const { Pressable, Text } = jest.requireActual('react-native');
  return {
    Button: ({ label, onPress }: { label: string; onPress: () => void }) =>
      createElement(
        Pressable,
        { accessibilityRole: 'button', onPress },
        createElement(Text, null, label),
      ),
    RowMenu: (props: RowMenuProps) => {
      mockMenu = props;
      return null;
    },
  };
});

// The reduced-motion setting, which a test turns on.
let mockReduced = false;
jest.mock('@/ui/motion/preference', () => ({
  ...jest.requireActual('@/ui/motion/preference'),
  useMotionPreference: () => mockReduced,
}));

/** On Android: long-presses the row, then picks the menu's first item, as a finger would. */
async function removeFromMenu(name: string) {
  await act(async () => fireEvent(row(name), 'longPress'));
  const remove = mockMenu?.items[0];
  expect(remove?.label).toBe('Remove from Watchlist');
  await act(async () => remove?.onPress());
}

/** A valid list item: its quote within its own 24-hour range. */
function item(id: string, name: string, price: string): AssetListItem {
  const quote: Quote = {
    ...fixtures.quote,
    id,
    price,
    reference24h: price,
    low24h: price,
    high24h: price,
    ts: fixtures.FIXTURE_NOW,
  };
  return { ...fixtures.assetListItem, id, symbol: id, name, quote };
}

const AAPL = item('AAPL', 'Apple Inc.', '189.23');
const MSFT = item('MSFT', 'Microsoft Corp.', '412.10');
const NVDA = item('NVDA', 'NVIDIA Corp.', '203.80');

type Setup = ReturnType<typeof createTestMarket>;

async function mountScreen(setup: Setup) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <MarketProvider market={setup.market}>{children}</MarketProvider>
    </GestureHandlerRootView>
  );
  await renderRouter(
    { _layout: () => <Stack />, index: WatchlistScreen },
    { initialUrl: '/', wrapper },
  );
  await wait(100);
}

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** The rows' names, top to bottom. */
function rows() {
  return screen
    .queryAllByRole('button')
    .map((button) => button.props.accessibilityLabel as string | undefined)
    .filter((label): label is string => label?.includes(', ') ?? false);
}

function row(name: string) {
  return screen.getByRole('button', { name: new RegExp(`^${name}`) });
}

async function swipe(id: string) {
  const pan = createGestureController(`swipe-${id}`);
  await act(async () => {
    pan.begin({ translationX: 0 });
    pan.activate({ translationX: SWIPE.activation });
    pan.update({ translationX: SWIPE.activation + 100 });
    pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 });
    jest.advanceTimersByTime(16);
  });
}

describe('WatchlistScreen', () => {
  let setup: Setup;

  beforeEach(() => {
    jest.useFakeTimers();
    setup = createTestMarket({ responses: new Map([['/assets', { assets: [AAPL, MSFT, NVDA] }]]) });
    // The most recently starred first.
    watchlistStore.setState({ ids: ['NVDA', 'MSFT', 'AAPL'] });
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
    // Clears each spy's calls as well, so a later test's spy on the same method starts empty.
    jest.clearAllMocks();
    jest.restoreAllMocks();
    mockReduced = false;
    mockMenu = undefined;
  });

  it('shows the starred stocks, most recently starred first', async () => {
    await mountScreen(setup);
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Microsoft Corp., MSFT', 'Apple Inc., AAPL']);
    expect(screen.getByTestId('watchlist-top')).toBeTruthy();
  });

  it('keeps a buffered Watchlist price fresh as its row scrolls into view', async () => {
    let viewport!: Viewport;
    const observe = Viewport.prototype.observe;
    let offset = 0;
    const positions = new Map([
      ['NVDA', 230],
      ['MSFT', 300],
      ['AAPL', 370],
    ]);
    jest.spyOn(Viewport.prototype, 'observe').mockImplementation(function (
      this: Viewport,
      id,
      node,
    ) {
      viewport = this;
      const start = positions.get(id);
      return observe.call(
        this,
        id,
        start === undefined
          ? node
          : {
              getBoundingClientRect: () => ({ top: start - offset, bottom: start + 70 - offset }),
            },
      );
    });
    await mountScreen(setup);
    viewport.setRoot({ getBoundingClientRect: () => ({ top: 0, bottom: 300 }) });
    const socket = setup.sockets.latest();
    await act(async () => {
      socket.open();
      socket.receive({ ...fixtures.heartbeatMessage, topics: ['biggest_moves'] });
    });
    await wait(250);
    await wait(250);
    const message = socket.sent.find((m) => m.type === 'subscribe' && m.ids.includes('MSFT'));
    if (message?.type !== 'subscribe') throw new Error('Missing buffered MSFT subscription');
    expect(message.ids).not.toContain('AAPL');
    expect(setup.market.stream.isQuotePending('MSFT')).toBe(true);
    await act(async () =>
      socket.receive({
        v: 1,
        type: 'snapshot',
        requestId: message.requestId,
        quotes: [{ ...MSFT.quote, ts: MSFT.quote.ts + 1, price: '412.11', high24h: '412.11' }],
      }),
    );
    expect(setup.market.stream.isQuotePending('MSFT')).toBe(false);
    expect(setup.market.store.getHeadline('MSFT')?.price).toBe('412.11');
    const sent = socket.sent.length;
    offset = 70;
    viewport.scroll(offset);
    await wait(250);
    await wait(250);
    expect(
      socket.sent
        .slice(sent)
        .filter(
          (m) => (m.type === 'subscribe' || m.type === 'unsubscribe') && m.ids.includes('MSFT'),
        ),
    ).toEqual([]);
    expect(setup.market.stream.isQuotePending('MSFT')).toBe(false);
  });

  it('removes a swiped stock from the store at once, then its row', async () => {
    await mountScreen(setup);
    await swipe('MSFT');
    expect(watchlistStore.getState().ids).toEqual(['NVDA', 'AAPL']);
    // Reanimated's Jest mock ends timings at once; the motion is checked on device.
    await wait(600);
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
  });

  it('removes a stock at once when the store drops it from elsewhere', async () => {
    await mountScreen(setup);
    await act(async () => watchlistStore.getState().remove('MSFT'));
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
  });

  it('keeps a row a screen reader removed, frozen, until it has gone', async () => {
    await mountScreen(setup);
    await act(async () =>
      fireEvent(row('Microsoft Corp.'), 'accessibilityAction', {
        nativeEvent: { actionName: 'toggleWatch' },
      }),
    );
    expect(watchlistStore.getState().ids).toEqual(['NVDA', 'AAPL']);
    // The row stays in place, still reading as watched, with no actions.
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Microsoft Corp., MSFT', 'Apple Inc., AAPL']);
    const leaving = row('Microsoft Corp.');
    expect(leaving.props.accessibilityValue.text).toContain('on your Watchlist');
    expect(leaving.props.accessibilityActions).toEqual([]);
    await wait(600);
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
  });

  it('shows the empty state on the first frame with nothing starred, whatever the request is doing', async () => {
    watchlistStore.setState({ ids: [] });
    setup.responses.set('/assets', { status: 500, body: fixtures.apiError });
    await mountScreen(setup);
    expect(screen.getByText('Nothing on your Watchlist yet')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Browse Stocks' })).toBeTruthy();
    expect(screen.queryByTestId('watchlist-top')).toBeNull();
    expect(screen.queryByLabelText('Loading')).toBeNull();
    expect(screen.queryByText('Couldn’t load the market')).toBeNull();
  });

  it('refreshes the visible error screen when saved stocks could not be loaded', async () => {
    setup.responses.set('/assets', { status: 400, body: fixtures.apiError });
    await mountScreen(setup);
    let scroll = screen.getByText("Couldn't load the market").parent;
    while (scroll && !('refreshControl' in scroll.props)) scroll = scroll.parent;
    const control = scroll?.props.refreshControl as
      { props: { onRefresh: () => void } } | undefined;
    expect(control).toBeDefined();
    setup.responses.set('/assets', { assets: [AAPL, MSFT, NVDA] });
    await act(async () => {
      control!.props.onRefresh();
      await jest.advanceTimersByTimeAsync(100);
    });
    expect(rows()).toContain('Apple Inc., AAPL');
  });

  it('opens the Stocks list itself from the empty state, dismissing a detail left open there', async () => {
    watchlistStore.setState({ ids: [] });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <GestureHandlerRootView>
        <MarketProvider market={setup.market}>{children}</MarketProvider>
      </GestureHandlerRootView>
    );
    // The app's tabs, each with its own stack, and a stock's detail open over Stocks.
    const app = await renderRouter(
      {
        _layout: () => (
          <Tabs>
            <Tabs.Screen name="(stocks)" />
            <Tabs.Screen name="(watchlist)" />
          </Tabs>
        ),
        '(stocks)/_layout': () => <Stack />,
        '(stocks)/index': () => <Text>Stocks list</Text>,
        '(stocks)/asset/[id]': () => <Text>Detail</Text>,
        '(watchlist)/_layout': () => <Stack />,
        '(watchlist)/watchlist': WatchlistScreen,
      },
      { initialUrl: '/', wrapper },
    );
    await act(async () => router.push('/asset/AAPL'));
    await act(async () => router.navigate('/watchlist'));
    await wait(100);

    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Browse Stocks' })));
    expect(screen).toHavePathname('/');
    const tabs = app.getRouterState()?.routes[0]?.state;
    const stocks = tabs?.routes.find((route) => route.name === '(stocks)')?.state;
    expect(stocks?.routes.map((route) => route.name)).toEqual(['index']);
  });

  it('shows placeholders while the list loads, then the rows', async () => {
    setup.responses.clear();
    await mountScreen(setup);
    expect(screen.getByLabelText('Loading')).toBeTruthy();
    expect(rows()).toEqual([]);
    setup.responses.set('/assets', { assets: [AAPL, MSFT, NVDA] });
    await wait(5000);
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Microsoft Corp., MSFT', 'Apple Inc., AAPL']);
  });

  it('shows the empty state after the last row leaves', async () => {
    watchlistStore.setState({ ids: ['AAPL'] });
    await mountScreen(setup);
    await swipe('AAPL');
    await wait(600);
    expect(rows()).toEqual([]);
    expect(screen.getByText('Nothing on your Watchlist yet')).toBeTruthy();
    expect(screen.queryByTestId('watchlist-top')).toBeNull();
  });

  it('moves a screen reader’s focus to the next row once the row has gone and the confirmation was spoken', async () => {
    const listeners: Record<string, (event: { announcement: string; success: boolean }) => void> =
      {};
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockImplementation((event: string, handler: unknown) => {
        listeners[event] = handler as (typeof listeners)[string];
        return { remove: () => {} } as ReturnType<typeof AccessibilityInfo.addEventListener>;
      });
    const focus = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => {});
    await mountScreen(setup);

    await act(async () =>
      fireEvent(row('Microsoft Corp.'), 'accessibilityAction', {
        nativeEvent: { actionName: 'toggleWatch' },
      }),
    );
    expect(announce).toHaveBeenCalledWith('Removed from Watchlist', { queue: true });
    await wait(600);
    // The row has gone, but the confirmation is still being spoken.
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
    expect(focus).not.toHaveBeenCalled();

    // Another announcement, such as the capsule's, ending first doesn't count.
    await act(async () =>
      listeners.announcementFinished?.({ announcement: 'Reconnecting…', success: true }),
    );
    expect(focus).not.toHaveBeenCalled();
    await act(async () =>
      listeners.announcementFinished?.({ announcement: 'Removed from Watchlist', success: true }),
    );
    await wait(0);
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus.mock.calls[0]?.[1]).toBe('focus');
    jest.restoreAllMocks();
  });

  it('waits for iOS’s context menu to close, longer while it cross-fades under Reduce Motion', () => {
    // Measured on device from the action to the menu's last frame, plus a frame.
    expect(menuCloseMs(false)).toBe(250);
    expect(menuCloseMs(true)).toBe(330);
  });

  describe('on Android', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'android');
      jest
        .spyOn(View.prototype as unknown as HostInstance, 'measureInWindow')
        .mockImplementation(function (this: unknown, callback) {
          callback(16, 120, 360, 72);
        });
    });

    it('waits for Compose’s menu to close, or not at all with animations off', () => {
      expect(menuCloseMs(false)).toBe(130);
      expect(menuCloseMs(true)).toBe(0);
    });

    it('keeps a row removed from the menu at rest until the menu has closed', async () => {
      await mountScreen(setup);
      await removeFromMenu('Microsoft Corp.');
      expect(watchlistStore.getState().ids).toEqual(['NVDA', 'AAPL']);
      await wait(100);
      expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Microsoft Corp., MSFT', 'Apple Inc., AAPL']);
      // Past the wait, the row slides out from rest; its start runs on the UI thread, which Jest
      // reaches in the next act.
      await wait(100);
      await wait(600);
      expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
    });

    it('fades the only row’s card into the empty state after the menu has closed', async () => {
      watchlistStore.setState({ ids: ['AAPL'] });
      await mountScreen(setup);
      await removeFromMenu('Apple Inc.');
      // The menu is still closing: the row and the card stay, and the empty state waits.
      await wait(100);
      expect(rows()).toEqual(['Apple Inc., AAPL']);
      expect(screen.getByTestId('watchlist-top')).toBeTruthy();
      expect(screen.queryByText('Nothing on your Watchlist yet')).toBeNull();
      await wait(100);
      await wait(600);
      expect(rows()).toEqual([]);
      expect(screen.getByText('Nothing on your Watchlist yet')).toBeTruthy();
    });
  });

  it('on Android, moves TalkBack’s focus once TalkBack has settled after the row has gone', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const focus = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    await mountScreen(setup);
    await act(async () =>
      fireEvent(row('Microsoft Corp.'), 'accessibilityAction', {
        nativeEvent: { actionName: 'toggleWatch' },
      }),
    );
    // Jest ends the slide at once; the row has gone, and TalkBack is given time to settle.
    await wait(100);
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
    expect(focus).not.toHaveBeenCalled();
    await wait(500);
    expect(focus).toHaveBeenCalledTimes(1);
  });

  describe('under reduced motion', () => {
    beforeEach(() => {
      mockReduced = true;
    });

    it('removes a swiped row in the store’s commit', async () => {
      await mountScreen(setup);
      await swipe('MSFT');
      expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
    });

    it('swaps the only row’s card for the empty state in one commit, with no fade', async () => {
      watchlistStore.setState({ ids: ['AAPL'] });
      await mountScreen(setup);
      await swipe('AAPL');
      expect(rows()).toEqual([]);
      expect(screen.getByText('Nothing on your Watchlist yet')).toBeTruthy();
      expect(screen.queryByTestId('watchlist-top')).toBeNull();
    });
  });

  it('hides a starred stock the market no longer lists, keeping it saved', async () => {
    watchlistStore.setState({ ids: ['INTC', 'AAPL'] });
    await mountScreen(setup);
    expect(rows()).toEqual(['Apple Inc., AAPL']);
    expect(watchlistStore.getState().ids).toEqual(['INTC', 'AAPL']);
  });
});

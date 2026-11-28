import type { Quote } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';
import { act, cleanup, render, screen } from '@testing-library/react-native';
import { Profiler, useEffect, type ReactNode } from 'react';
import { Text } from 'react-native';

import { useAssetList, useQueriesOnline, useRefreshAssetList } from '@/core/api/hooks';
import { RequestError } from '@/core/api/client';
import {
  useBiggestMoves,
  useDayChange,
  useLiveQuote,
  useQuoteSubscription,
  useReconnectNow,
} from '@/core/realtime/hooks';
import { OFFLINE_SETTLE_MS } from '@/core/status/network';
import {
  useCapsule,
  useCapsuleInset,
  useNetworkConnected,
  useSetCapsuleInset,
  useStale,
} from '@/core/status/hooks';

import { MarketProvider } from '../MarketProvider';
import { createTestMarket } from '../testing';

function quote(overrides: Partial<Quote> = {}): Quote {
  return { ...fixtures.quote, ts: Date.now(), ...overrides };
}

function Price({ id, label }: { id: string; label: string }) {
  const headline = useLiveQuote(id);
  return <Text accessibilityLabel={label}>{headline?.price ?? '—'}</Text>;
}

function Change({ id }: { id: string }) {
  const day = useDayChange(id);
  return <Text accessibilityLabel="change">{day?.change ?? '—'}</Text>;
}

function Moves({ ids, active = true }: { ids: string[]; active?: boolean }) {
  const { rise, fall } = useBiggestMoves(ids, { active, holdMs: 5000 });
  return <Text accessibilityLabel="moves">{`${rise?.id ?? '—'} ${fall?.id ?? '—'}`}</Text>;
}

function Stale() {
  const stale = useStale();
  const { message } = useCapsule();
  return (
    <Text accessibilityLabel="capsule">{`${stale ? 'stale' : 'fresh'} ${message ?? 'none'}`}</Text>
  );
}

function Holder({ ids, active = true }: { ids: string[]; active?: boolean }) {
  useQuoteSubscription(ids, active);
  return null;
}

function List() {
  const { data } = useAssetList();
  return (
    <Text accessibilityLabel="list">{data?.map((asset) => asset.id).join(',') ?? 'loading'}</Text>
  );
}

function Inset({ height }: { height: number }) {
  const setInset = useSetCapsuleInset();
  useEffect(() => setInset(height), [setInset, height]);
  return <Text accessibilityLabel="inset">{String(useCapsuleInset())}</Text>;
}

/** Reconnects each time `presses` grows, as pull to refresh would. */
function Reconnect({ presses }: { presses: number }) {
  const reconnectNow = useReconnectNow();
  useEffect(() => {
    if (presses > 0) reconnectNow();
  }, [reconnectNow, presses]);
  return null;
}

function Connection() {
  const network = useNetworkConnected();
  const online = useQueriesOnline();
  return <Text accessibilityLabel="connection">{`${String(network)} ${String(online)}`}</Text>;
}

/** The refresh, as the Stocks screen's pull to refresh uses it, kept here once mounted. */
const handle: { refresh?: () => Promise<unknown> } = {};
function Refresher() {
  const refresh = useRefreshAssetList();
  useEffect(() => {
    handle.refresh = refresh;
  }, [refresh]);
  return null;
}

/** Runs the refresh, returning its result or the error it threw. */
async function refreshOnce(): Promise<unknown> {
  let outcome: unknown;
  await act(async () => {
    outcome = await handle.refresh!().catch((error: unknown) => error);
  });
  return outcome;
}

type Setup = ReturnType<typeof createTestMarket>;

/** The provider and a Profiler around `children`, the same shape for every render and rerender. */
function tree(setup: Setup, commits: number[], children: ReactNode) {
  return (
    <MarketProvider market={setup.market}>
      <Profiler id="probe" onRender={() => commits.push(Date.now())}>
        {children}
      </Profiler>
    </MarketProvider>
  );
}

async function mount(children: ReactNode, setup = createTestMarket()) {
  const commits: number[] = [];
  const view = await render(tree(setup, commits, children));
  const rerender = (next: ReactNode) => view.rerender(tree(setup, commits, next));
  return { ...setup, view, commits, rerender };
}

const text = (label: string) => screen.getByLabelText(label).props.children as string;

describe('the market’s hooks', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(fixtures.FIXTURE_NOW);
  });

  afterEach(async () => {
    // Unmount while the fake timers still run, so Query's cache cleanup never gets a real timer
    // that keeps Jest from exiting.
    await cleanup();
    jest.useRealTimers();
  });

  it('picks the biggest moves, holding every id while active and re-rendering only when a tile changes', async () => {
    const ids = ['AAPL', 'MSFT', 'TSLA'];
    const at = (id: string, price: string, ts = Date.now()) =>
      quote({ id, price, ts, reference24h: '100.00' });
    const { market, commits, rerender } = await mount(<Moves ids={ids} />);
    await act(async () =>
      market.store.apply(
        [at('AAPL', '103.15'), at('MSFT', '101.20'), at('TSLA', '97.92')],
        'snapshot',
      ),
    );
    expect(text('moves')).toBe('AAPL TSLA');
    expect(market.store.heldIds()).toEqual(expect.arrayContaining(ids));

    const before = commits.length;
    await act(async () => market.store.apply([at('MSFT', '101.30', Date.now() + 1)], 'frame'));
    expect(commits.length).toBe(before);

    await act(async () => rerender(<Moves ids={ids} active={false} />));
    expect(market.store.heldIds()).toEqual([]);
  });

  it('re-renders a reader on a price change, and not on a volume-only tick', async () => {
    const { market, commits } = await mount(<Price id="AAPL" label="price" />);
    await act(async () => market.store.apply([quote()], 'snapshot'));
    expect(text('price')).toBe('189.23');
    const before = commits.length;
    await act(async () =>
      market.store.apply([quote({ ts: Date.now() + 1, volume24h: 50_000_000 })], 'frame'),
    );
    expect(commits.length).toBe(before);
    await act(async () =>
      market.store.apply([quote({ ts: Date.now() + 2, price: '189.30' })], 'frame'),
    );
    expect(text('price')).toBe('189.30');
    expect(commits.length).toBe(before + 1);
  });

  it('shows one frame in every reader of an asset in the same commit', async () => {
    const { market, sockets, commits } = await mount(
      <>
        <Holder ids={['AAPL']} />
        <Price id="AAPL" label="first" />
        <Price id="AAPL" label="second" />
        <Change id="AAPL" />
      </>,
    );
    await act(async () => {
      sockets.latest().open();
      sockets.latest().receive({ v: 1, type: 'snapshot', quotes: [quote()] });
    });
    const before = commits.length;
    await act(async () => {
      sockets.latest().receive({
        v: 1,
        type: 'quotes',
        quotes: [quote({ ts: Date.now() + 1, price: '190.00' })],
      });
    });
    expect(commits.length - before).toBe(1);
    expect(text('first')).toMatch(/^190\.00/);
    expect(text('second')).toMatch(/^190\.00/);
    expect(text('change')).toBe('2.50');
    expect(market.store.getHeadline('AAPL')?.move).toBe('up');
  });

  it('applies the snapshot’s prices and clears the stale marks in the same commit', async () => {
    const { sockets, commits } = await mount(
      <>
        <Holder ids={['AAPL']} />
        <Price id="AAPL" label="price" />
        <Stale />
      </>,
    );
    // The socket never becomes ready, so the capsule shows a problem after the grace period.
    await act(async () => {
      jest.advanceTimersByTime(4000);
    });
    expect(text('capsule')).toBe('stale connecting');

    // "Connecting…" has shown for its minimum dwell, and the socket is still within its timeout.
    const socket = sockets.latest();
    const before = commits.length;
    await act(async () => {
      socket.open();
      socket.receive({ v: 1, type: 'snapshot', quotes: [quote()] });
    });
    expect(commits.length - before).toBe(1);
    expect(text('price')).toMatch(/^189\.23/);
    expect(text('capsule')).toBe('fresh live');
  });

  it('holds ids on mount, holds new ids before releasing old ones, and releases on unmount', async () => {
    const { market, view, rerender } = await mount(<Holder ids={['AAPL', 'MSFT']} />);
    const changes: unknown[] = [];
    market.store.onHoldChange((change) => changes.push(change));
    expect(market.store.heldIds().sort()).toEqual(['AAPL', 'MSFT']);

    await rerender(<Holder ids={['MSFT', 'NVDA']} />);
    expect(changes).toEqual([
      { added: ['NVDA'], removed: [] },
      { added: [], removed: ['AAPL'] },
    ]);

    await rerender(<Holder ids={['MSFT', 'NVDA']} active={false} />);
    expect(market.store.heldIds()).toEqual([]);

    await rerender(<Holder ids={['MSFT']} />);
    await view.unmount();
    expect(market.store.heldIds()).toEqual([]);
  });

  it('shows the new asset’s price in the same render when a recycled reader switches ids', async () => {
    const { market, rerender } = await mount(<Price id="AAPL" label="price" />);
    await act(async () =>
      market.store.apply(
        [quote(), quote({ id: 'MSFT', price: '420.00', high24h: '421.00' })],
        'snapshot',
      ),
    );
    expect(text('price')).toMatch(/^189\.23/);
    await rerender(<Price id="MSFT" label="price" />);
    expect(text('price')).toMatch(/^420\.00/);
  });

  it('loads the list through the provider, seeding the store', async () => {
    const setup = createTestMarket();
    setup.responses.set('/assets', fixtures.assetListResponse);
    const { market } = await mount(<List />, setup);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
    expect(text('list')).toBe('AAPL');
    expect(market.store.getHeadline('AAPL')?.price).toBe('189.23');
  });

  it('refreshes the list once, writing it to the cache and keeping unchanged assets', async () => {
    const setup = createTestMarket();
    setup.responses.set('/assets', fixtures.assetListResponse);
    const { market } = await mount(
      <>
        <List />
        <Refresher />
      </>,
      setup,
    );
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
    const before = market.queryClient.getQueryData<{ sparkline: unknown }[]>(['assets', 'list']);

    const requests = setup.requests.length;
    const result = await refreshOnce();
    expect(setup.requests.length).toBe(requests + 1);
    expect(Array.isArray(result)).toBe(true);
    const after = market.queryClient.getQueryData<{ sparkline: unknown }[]>(['assets', 'list']);
    // Structural sharing keeps the same series, so no sparkline fades.
    expect(after?.[0]?.sparkline).toBe(before?.[0]?.sparkline);
  });

  it('fails a refresh once, with no retries, saying whether the stream was live', async () => {
    const setup = createTestMarket();
    setup.responses.set('/assets', fixtures.assetListResponse);
    const { sockets } = await mount(
      <>
        <Holder ids={['AAPL']} />
        <List />
        <Refresher />
      </>,
      setup,
    );
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });

    // Not live: the socket never opened.
    setup.responses.set('/assets', { status: 500, body: fixtures.apiError });
    const requests = setup.requests.length;
    const offline = await refreshOnce();
    expect(offline).toBeInstanceOf(RequestError);
    expect((offline as RequestError).whileLive).toBe(false);
    expect(setup.requests.length).toBe(requests + 1);

    // Live: a snapshot arrived.
    await act(async () => {
      sockets.latest().open();
      sockets.latest().receive({ v: 1, type: 'snapshot', quotes: [quote()] });
    });
    const live = await refreshOnce();
    expect((live as RequestError).whileLive).toBe(true);
    expect(setup.requests.length).toBe(requests + 2);
  });

  it('refetches the list when the server refuses an id the list still shows', async () => {
    const setup = createTestMarket();
    setup.responses.set('/assets', fixtures.assetListResponse);
    const { sockets, requests } = await mount(<List />, setup);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
    const listRequests = () => requests.filter((path) => path === '/assets').length;
    const before = listRequests();

    await act(async () => {
      sockets.latest().open();
      sockets.latest().receive({
        v: 1,
        type: 'error',
        code: 'unknown_asset',
        message: 'Unknown asset',
        ids: ['AAPL'],
      });
      await jest.advanceTimersByTimeAsync(0);
    });
    expect(listRequests()).toBe(before + 1);
  });

  it('refetches nothing for a refused id the list no longer shows', async () => {
    const setup = createTestMarket();
    setup.responses.set('/assets', fixtures.assetListResponse);
    const { sockets, requests } = await mount(<List />, setup);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
    const before = requests.length;

    await act(async () => {
      sockets.latest().open();
      sockets.latest().receive({
        v: 1,
        type: 'error',
        code: 'unknown_asset',
        message: 'Unknown asset',
        ids: ['ZZZZ'],
      });
      await jest.advanceTimersByTimeAsync(0);
    });
    expect(requests.length).toBe(before);
  });

  it('writes the capsule’s height for lists to read', async () => {
    const { rerender } = await mount(<Inset height={48} />);
    expect(text('inset')).toBe('48');
    await rerender(<Inset height={0} />);
    expect(text('inset')).toBe('0');
  });

  it('reconnects at once while the stream waits out its backoff', async () => {
    const { market, sockets, rerender } = await mount(<Reconnect presses={0} />);
    await act(async () => {
      sockets.latest().open();
      sockets.latest().receive({ v: 1, type: 'heartbeat', ts: Date.now() });
      sockets.latest().drop();
    });
    expect(market.stream.getStatus().state).toBe('waiting');
    const created = sockets.sockets.length;
    await rerender(<Reconnect presses={1} />);
    expect(sockets.sockets.length).toBe(created + 1);
    expect(market.stream.getStatus().state).toBe('connecting');
  });

  it('shows the device’s network and whether queries count the market as reachable', async () => {
    const { network } = await mount(<Connection />);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
    expect(text('connection')).toBe('true true');
    // The socket never opens: past the grace period, health shows a problem and queries wait.
    await act(async () => {
      network.set(false);
      await jest.advanceTimersByTimeAsync(Math.max(OFFLINE_SETTLE_MS, 4000));
    });
    expect(text('connection')).toBe('false false');
  });
});

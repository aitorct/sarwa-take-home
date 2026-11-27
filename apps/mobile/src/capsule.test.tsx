// The status capsule as the root layout connects it: each message's mark and text from the
// capsule's state, and each announcement spoken once.
import * as fixtures from '@markets/contracts/fixtures';
import { act, cleanup, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { ConnectedCapsule } from '@/app/_layout';
import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import type { CapsuleMessage } from '@/core/status';

initI18n({});

type Setup = ReturnType<typeof createTestMarket>;

async function mount(setup: Setup) {
  await render(
    <MarketProvider market={setup.market}>
      <ConnectedCapsule />
    </MarketProvider>,
  );
}

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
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

async function goLive(setup: Setup) {
  await act(async () => {
    setup.sockets.latest().open();
    setup.sockets.latest().receive({ v: 1, type: 'heartbeat', ts: Date.now() });
  });
}

describe('the connected status capsule', () => {
  let announce: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(fixtures.FIXTURE_NOW);
    announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => {});
  });

  afterEach(async () => {
    await cleanup();
    announce.mockRestore();
    jest.useRealTimers();
  });

  it.each<[CapsuleMessage, string, string, string]>([
    ['connecting', 'Connecting…', 'Connecting…', 'pulse'],
    ['reconnecting', 'Reconnecting…', 'Reconnecting…', 'pulse'],
    ['offline', "You're offline", "You're offline. Prices may be out of date.", 'offline'],
    [
      'unreachable',
      "Can't reach the market",
      "Can't reach the market. Prices may be out of date.",
      'offline',
    ],
    ['live', 'Live', 'Live', 'live'],
    ['refreshFailed', "Couldn't refresh", "Couldn't refresh", 'dot'],
  ])('shows %s with its text, spoken text and mark', async (message, text, spoken, mark) => {
    const setup = createTestMarket();
    jest
      .spyOn(setup.market.capsule, 'getView')
      .mockReturnValue({ message, stale: message !== 'live', announcement: undefined });
    await mount(setup);

    expect(screen.getByText(text)).toBeOnTheScreen();
    expect(screen.getByLabelText(spoken)).toBeOnTheScreen();
    expect(screen.getByTestId(`capsule-mark-${mark}`)).toBeOnTheScreen();
  });

  it('shows nothing while the stream is live', async () => {
    const setup = createTestMarket();
    await mount(setup);
    await goLive(setup);
    await waitLive(setup, 5000);
    expect(screen.queryByText(/./)).not.toBeOnTheScreen();
  });

  it('announces an outage once, and the recovery once, queued behind what is being read', async () => {
    const setup = createTestMarket();
    await mount(setup);
    await goLive(setup);
    await waitLive(setup, 2000);

    await act(async () => setup.network.set(false));
    await wait(10_000);
    expect(screen.getByText("You're offline")).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenLastCalledWith("You're offline. Prices may be out of date.", {
      queue: true,
    });

    await act(async () => setup.network.set(true));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5000);
    });
    await goLive(setup);
    await waitLive(setup, 5000);
    expect(announce).toHaveBeenCalledTimes(2);
    expect(announce).toHaveBeenLastCalledWith('Prices are live again', { queue: true });
  });

  it('announces a failed refresh once', async () => {
    const setup = createTestMarket();
    await mount(setup);
    await goLive(setup);
    await waitLive(setup, 2000);

    await act(async () => setup.market.capsule.postNotice());
    await waitLive(setup, 4000);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenLastCalledWith("Couldn't refresh", { queue: true });
  });
});

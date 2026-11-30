import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { useRef, type ReactNode } from 'react';
import { Platform, Pressable, View, type HostInstance } from 'react-native';

import { initI18n } from '@/core/i18n';
import { useRowMenuToggle, watchlistCatalogs, watchlistStore } from '@/features/watchlist';
import type { RowMenuProps } from '@/ui/native';

import { marketsCatalogs } from '../index';
import { menuCloseMs } from '../menu/menuClose';
import { RowMenuProvider, useIsMenuOpen, useRowMenu } from '../menu/RowMenuProvider';

initI18n({ markets: marketsCatalogs, watchlist: watchlistCatalogs });

// Expo UI's menu is native; this stand-in records what the provider asks it to show.
let shown: RowMenuProps | undefined;
jest.mock('@/ui/native', () => ({
  RowMenu: (props: RowMenuProps) => {
    shown = props;
    return null;
  },
}));

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

/** A row whose long-press opens the menu, as a stock row's does on Android, or a tile's. */
function Row({ id, tile = false }: { id: string; tile?: boolean }) {
  const menu = useRowMenu();
  const toggle = useRowMenuToggle(id, menuCloseMs(false));
  const ref = useRef<HostInstance>(null);
  const isOpen = useIsMenuOpen(id, ref);
  const name = tile ? 'tile' : 'row';
  return (
    <Pressable
      ref={ref}
      testID={isOpen ? `${name}-open` : name}
      onLongPress={() => menu?.open(id, ref, tile ? 'start' : 'end', toggle)}
    />
  );
}

async function open() {
  await act(async () => fireEvent(screen.getByTestId('row'), 'longPress'));
}

function rowOpen() {
  return screen.queryByTestId('row-open') !== null;
}

function Screen({ children, onRemove }: { children: ReactNode; onRemove?: (id: string) => void }) {
  return <RowMenuProvider onRemove={onRemove}>{children}</RowMenuProvider>;
}

describe('RowMenuProvider', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android');
    // Every view measures as the row would: the screen at the origin, the row below the app bar.
    jest
      .spyOn(View.prototype as unknown as HostInstance, 'measureInWindow')
      .mockImplementation(function (this: unknown, callback) {
        callback(16, 120, 360, 72);
      });
    watchlistStore.setState({ ids: [] });
    shown = undefined;
    mockPush.mockClear();
  });

  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it('opens the menu at the row’s end edge, with its items fixed when it opens', async () => {
    await render(
      <Screen>
        <Row id="AAPL" />
      </Screen>,
    );
    await open();
    expect(shown?.anchor).toEqual({ x: 360, y: 0, height: 72 });
    expect(shown?.items.map((item) => item.label)).toEqual(['Add to Watchlist', 'Open']);
    expect(rowOpen()).toBe(true);

    // Adding from the menu toggles the store; the items don't change while it closes.
    await act(async () => shown?.items[0]?.onPress());
    expect(watchlistStore.getState().ids).toEqual(['AAPL']);
    expect(shown?.items[0]?.label).toBe('Add to Watchlist');
    await act(async () => shown?.onDismiss());
    expect(shown?.anchor).toBeNull();
    expect(rowOpen()).toBe(false);
  });

  it('opens a tile’s menu at its start edge, and keeps only the tile pressed', async () => {
    await render(
      <Screen>
        <Row id="AAPL" tile />
        <Row id="AAPL" />
      </Screen>,
    );
    await act(async () => fireEvent(screen.getByTestId('tile'), 'longPress'));
    expect(shown?.anchor).toEqual({ x: 0, y: 0, height: 72 });
    expect(screen.queryByTestId('tile-open')).not.toBeNull();
    // The same stock's row in the list stays as it was.
    expect(screen.queryByTestId('row')).not.toBeNull();
    expect(rowOpen()).toBe(false);
  });

  it('hands a removal to the screen when it removes rows itself', async () => {
    watchlistStore.setState({ ids: ['AAPL'] });
    const onRemove = jest.fn();
    await render(
      <Screen onRemove={onRemove}>
        <Row id="AAPL" />
      </Screen>,
    );
    await open();
    expect(shown?.items.map((item) => item.label)).toEqual(['Remove from Watchlist', 'Open']);
    await act(async () => shown?.items[0]?.onPress());
    expect(onRemove).toHaveBeenCalledWith('AAPL');
    expect(watchlistStore.getState().ids).toEqual(['AAPL']);
  });

  it('opens the stock', async () => {
    await render(
      <Screen>
        <Row id="BRK-B" />
      </Screen>,
    );
    await open();
    await act(async () => shown?.items[1]?.onPress());
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/asset/[id]', params: { id: 'BRK-B' } });
  });
});

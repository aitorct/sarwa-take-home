import { Stack } from 'expo-router';
import { act, cleanup, renderRouter, screen } from 'expo-router/testing-library';
import { useEffect, type ReactElement } from 'react';
import { Platform, Text } from 'react-native';

import type { LargeAppBarProps } from '@/ui/native';

import { AppBarHeader, RootAppBar, useAppBarHeights, useListAppBar } from '../appBar';
import { rootScreenOptions } from '../chrome';

// The bar is a native view; the stand-in keeps the props it was last given.
let mockBar: LargeAppBarProps | undefined;
jest.mock('@/ui/native', () => ({
  LargeAppBar: (props: LargeAppBarProps) => {
    mockBar = props;
    return null;
  },
}));

/** A root screen's list: shows the bar's heights and registers a scroll view as tag 42. */
function List() {
  const appBar = useListAppBar();
  const heights = useAppBarHeights();
  const scrollRef = appBar?.scrollRef;
  useEffect(() => scrollRef?.({ getScrollableNode: () => 42 }), [scrollRef]);
  return (
    <Text>
      {appBar ? `list ${appBar.heights.expanded}/${appBar.heights.collapsed}` : 'no bar'}
      {heights ? ` screen ${heights.expanded}` : ''}
    </Text>
  );
}

/** A stack whose root screen draws the bar in its header, as Android's roots do, or doesn't. */
function renderStack(withBar: boolean) {
  return renderRouter(
    {
      _layout: () => (
        <Stack>
          <Stack.Screen
            name="index"
            options={
              withBar
                ? {
                    headerTransparent: true,
                    header: ({ route }) => <AppBarHeader routeKey={route.key} title="Stocks" />,
                  }
                : {}
            }
          />
        </Stack>
      ),
      index: List,
    },
    { initialUrl: '/' },
  );
}

describe('the app bar on a root screen', () => {
  beforeEach(() => {
    mockBar = undefined;
  });

  afterEach(async () => {
    await cleanup();
  });

  it('gives the list the default heights until the bar measures, then the measured ones', async () => {
    await renderStack(true);
    expect(screen.getByText('list 120/64 screen 120')).toBeTruthy();
    await act(async () => mockBar?.onHeightsChange({ expanded: 190, collapsed: 116 }));
    expect(screen.getByText('list 190/116 screen 190')).toBeTruthy();
  });

  it('follows the scroll view the list registers', async () => {
    await renderStack(true);
    expect(mockBar?.scrollViewTag).toBe(42);
    expect(mockBar?.title).toBe('Stocks');
  });

  it('gives a screen without the bar none', async () => {
    await renderStack(false);
    expect(screen.getByText('no bar')).toBeTruthy();
    expect(mockBar).toBeUndefined();
  });
});

/** A root screen that declares the bar itself, under a stack whose header hasn't mounted. */
function DeclaringScreen() {
  return (
    <RootAppBar>
      <List />
    </RootAppBar>
  );
}

describe('RootAppBar', () => {
  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it('gives the list the bar on Android before the header mounts', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await renderRouter({ _layout: () => <Stack />, index: DeclaringScreen }, { initialUrl: '/' });
    // The heights an earlier test measured may stay under the same route key; the bar is what counts.
    expect(screen.getByText(/^list \d+\/\d+ screen \d+$/)).toBeTruthy();
  });

  it('declares nothing on iOS, which shows the system title', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await renderRouter({ _layout: () => <Stack />, index: DeclaringScreen }, { initialUrl: '/' });
    expect(screen.getByText('no bar')).toBeTruthy();
  });
});

describe('rootScreenOptions', () => {
  it('keeps the system large title on iOS', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const options = rootScreenOptions('Stocks');
    expect(options).toEqual({ title: 'Stocks', headerLargeTitleEnabled: true });
  });

  it('draws the large flexible app bar over the screen on Android', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const options = rootScreenOptions('Stocks');
    expect(options.headerTransparent).toBe(true);
    const header = options.header?.({
      route: { key: 'index-1', name: 'index' },
    } as Parameters<NonNullable<typeof options.header>>[0]) as ReactElement<{
      routeKey: string;
      title: string;
    }>;
    expect(header.type).toBe(AppBarHeader);
    expect(header.props).toEqual({ routeKey: 'index-1', title: 'Stocks' });
  });
});

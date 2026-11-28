import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { AppBarHeader } from '@/ui/navigation/appBar';

import { RouteError } from '../RouteError';

// Expo UI's button is a native view, which Jest renders as an empty placeholder, so the app's
// own wrapper becomes a plain pressable with the same label and handler.
jest.mock('@/ui/native', () => {
  const { createElement } = jest.requireActual('react');
  const { Pressable: RNPressable, Text: RNText } = jest.requireActual('react-native');
  return {
    Button: ({ label, onPress }: { label: string; onPress: () => void }) =>
      createElement(
        RNPressable,
        { accessibilityRole: 'button', onPress },
        createElement(RNText, null, label),
      ),
    // Android's app bar is a native view too; the header still registers it for its screen.
    LargeAppBar: () => null,
  };
});

const TITLE = 'Something went wrong';
const ACTION = 'Try again';

describe('RouteError', () => {
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    // React reports every error a boundary catches through console.error.
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(async () => {
    await cleanup();
    consoleError.mockRestore();
  });

  it('takes the route’s place when it fails, and Try again renders the route again', async () => {
    let fails = true;
    const onError = jest.fn<void, [Error]>();
    function Screen() {
      if (fails) throw new Error('broken');
      return <Text>Recovered</Text>;
    }
    function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
      return (
        <RouteError
          error={error}
          retry={retry}
          title={TITLE}
          actionLabel={ACTION}
          onError={onError}
        />
      );
    }

    await renderRouter(
      { _layout: () => <Stack />, index: { default: Screen, ErrorBoundary } },
      { initialUrl: '/' },
    );
    expect(screen.getByRole('header', { name: TITLE })).toBeOnTheScreen();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'broken' }));

    fails = false;
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: ACTION }));
    });
    expect(screen.getByText('Recovered')).toBeOnTheScreen();
    expect(screen.queryByText(TITLE)).not.toBeOnTheScreen();
  });

  it('reports each error once, however often it renders', async () => {
    const onError = jest.fn<void, [Error]>();
    const first = new Error('first');
    const second = new Error('second');
    function Harness() {
      const [state, setState] = useState({ error: first, renders: 0 });
      return (
        <>
          <Pressable onPress={() => setState((s) => ({ ...s, renders: s.renders + 1 }))}>
            <Text>Render again</Text>
          </Pressable>
          <Pressable onPress={() => setState((s) => ({ ...s, error: second }))}>
            <Text>Fail again</Text>
          </Pressable>
          <RouteError
            error={state.error}
            retry={() => Promise.resolve()}
            title={TITLE}
            actionLabel={ACTION}
            onError={onError}
          />
        </>
      );
    }

    await renderRouter({ _layout: () => <Stack />, index: Harness }, { initialUrl: '/' });
    await act(async () => {
      fireEvent.press(screen.getByText('Render again'));
    });
    await act(async () => {
      fireEvent.press(screen.getByText('Render again'));
    });
    expect(onError).toHaveBeenCalledTimes(1);

    await act(async () => {
      fireEvent.press(screen.getByText('Fail again'));
    });
    expect(onError).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenLastCalledWith(second);
  });

  it('starts below Android’s app bar, which stays over the failed screen', async () => {
    function Screen(): never {
      throw new Error('broken');
    }
    function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
      return (
        <RouteError
          error={error}
          retry={retry}
          title={TITLE}
          actionLabel={ACTION}
          onError={() => {}}
        />
      );
    }

    await renderRouter(
      {
        _layout: () => (
          <Stack>
            <Stack.Screen
              name="index"
              options={{
                headerTransparent: true,
                header: ({ route }) => <AppBarHeader routeKey={route.key} title="Stocks" />,
              }}
            />
          </Stack>
        ),
        index: { default: Screen, ErrorBoundary },
      },
      { initialUrl: '/' },
    );
    // The frame around the message is the nearest view with a top inset: the bar's expanded
    // edge, 120 dp under a status bar of 0 in tests.
    let node: ReturnType<typeof screen.getByRole> | null = screen.getByRole('header', {
      name: TITLE,
    });
    while (node && StyleSheet.flatten(node.props.style)?.paddingTop === undefined)
      node = node.parent;
    expect(StyleSheet.flatten(node?.props.style)?.paddingTop).toBe(120);
  });

  it('calls retry on Try again', async () => {
    const retry = jest.fn(() => Promise.resolve());
    await renderRouter(
      {
        _layout: () => <Stack />,
        index: () => (
          <RouteError
            error={new Error('broken')}
            retry={retry}
            title={TITLE}
            actionLabel={ACTION}
            onError={() => {}}
          />
        ),
      },
      { initialUrl: '/' },
    );
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: ACTION }));
    });
    expect(retry).toHaveBeenCalledTimes(1);
  });
});

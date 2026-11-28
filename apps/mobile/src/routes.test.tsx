// A screen route's error boundary: the route error view with the `common` strings, logging the
// failure once at `error` (plan 006, Decision 18). tooling/routes.test.js checks that every screen
// route exports one; they're the same few lines, so this checks the gallery's.
import { Stack } from 'expo-router';
import { cleanup, renderRouter, screen } from 'expo-router/testing-library';

import { ErrorBoundary } from '@/app/(stocks)/gallery';
import { initI18n } from '@/core/i18n';
import { setLogSink, type LogRecord } from '@/core/logging';

initI18n({});

// Expo UI's button is a native view, which Jest renders as an empty placeholder, so the app's
// own wrapper becomes a plain pressable with the same label and handler.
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
  };
});

describe('a screen route’s error boundary', () => {
  afterEach(async () => {
    await cleanup();
    setLogSink(null);
  });

  it('shows the route error with its text and logs the failure once, at error', async () => {
    const records: LogRecord[] = [];
    setLogSink((record) => records.push(record));
    const error = new Error('broken');

    await renderRouter(
      {
        _layout: () => <Stack />,
        index: () => <ErrorBoundary error={error} retry={() => Promise.resolve()} />,
      },
      { initialUrl: '/' },
    );
    expect(screen.getByRole('header', { name: 'Something went wrong' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
    expect(records).toEqual([
      expect.objectContaining({ level: 'error', scope: 'render', details: error }),
    ]);
  });
});

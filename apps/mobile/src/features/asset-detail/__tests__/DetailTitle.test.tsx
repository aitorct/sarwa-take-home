import { cleanup, render, screen } from '@testing-library/react-native';
import { isValidElement } from 'react';
import { StyleSheet } from 'react-native';

import { titleOptions } from '../DetailChrome';
import { DetailTitle, IOS_TITLE_SCALE_CAP, titleScale } from '../DetailTitle';

// The default text size, whatever the test environment's window reports.
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 402, height: 874, scale: 3, fontScale: 1 }),
}));

const LOGO = 'http://localhost:4000/logos/AAPL-1a2b3c4d.png';

afterEach(cleanup);

describe('titleScale', () => {
  it('follows the iOS system title: never below the default, and no larger than at XXL', () => {
    expect(titleScale(0.82, 'ios')).toBe(1);
    expect(titleScale(1, 'ios')).toBe(1);
    expect(titleScale(1.118, 'ios')).toBeCloseTo(1.118);
    expect(titleScale(1.235, 'ios')).toBeCloseTo(21 / 17);
    expect(titleScale(3.12, 'ios')).toBe(IOS_TITLE_SCALE_CAP);
  });

  it('caps Android’s logo at the row’s 1.3, so it shares the row’s decoded image', () => {
    expect(titleScale(1, 'android')).toBe(1);
    expect(titleScale(1.15, 'android')).toBeCloseTo(1.15);
    expect(titleScale(2, 'android')).toBe(1.3);
  });
});

describe('titleOptions', () => {
  const stock = { id: 'AAPL', symbol: 'AAPL', logoUrl: LOGO };

  it('keeps the symbol as iOS’s navigation item title, for the back menu and the Large Content Viewer', () => {
    expect(titleOptions(stock, 'ios').title).toBe('AAPL');
  });

  it('keeps Android’s native title empty, so the custom title sits in the same place on every push', () => {
    expect(titleOptions(stock, 'android').title).toBe('');
  });

  it('shows no title until the stock is known, as on a cold link', () => {
    for (const platform of ['ios', 'android'] as const) {
      const options = titleOptions({ id: 'AAPL', symbol: undefined, logoUrl: undefined }, platform);
      expect(options.title).toBe('');
      expect(options.headerTitle).toBeUndefined();
    }
  });

  it('draws the logo and the symbol once the stock is known', () => {
    const element = titleOptions(stock, 'ios').headerTitle?.();
    expect(isValidElement(element)).toBe(true);
    expect(element?.props).toMatchObject({ id: 'AAPL', symbol: 'AAPL', logoUrl: LOGO });
  });
});

describe('DetailTitle', () => {
  it('draws the 24-point logo, then the symbol in the navigation title type', async () => {
    await render(<DetailTitle id="AAPL" symbol="AAPL" logoUrl={LOGO} />);
    const image = screen.getByTestId('logo-AAPL-image', { includeHiddenElements: true });
    // Laid out at the row's size and scaled to 24 points.
    const [transform] = StyleSheet.flatten(image.props.style).transform as { scale: number }[];
    expect(transform?.scale).toBeCloseTo(24 / 36);
    const symbol = screen.getByText('AAPL', { includeHiddenElements: true });
    expect(StyleSheet.flatten(symbol.props.style)).toMatchObject({
      fontSize: 17,
      lineHeight: 22,
      fontWeight: '600',
    });
  });

  it('leaves iOS’s header element to the navigation bar’s own title control', async () => {
    await render(<DetailTitle id="AAPL" symbol="AAPL" logoUrl={LOGO} />);
    expect(screen.queryByRole('header')).toBeNull();
    const title = screen.getByTestId('detail-title', { includeHiddenElements: true });
    expect(title.props.accessibilityLabel).toBe('AAPL');
    expect(title.props.accessibilityRole).toBe('header');
  });

  it('shows the monogram in the slot for a stock without a logo', async () => {
    await render(<DetailTitle id="BRK-B" symbol="BRK.B" logoUrl={undefined} />);
    expect(screen.getByText('B', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('logo-BRK-B-image', { includeHiddenElements: true })).toBeNull();
  });
});

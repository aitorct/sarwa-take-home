import { tileLayout, tileSparklineScale } from '../moves/tileLayout';
import { rowLayout, rowTextScale, ROW_TEXT_SCALE_CAP, type RowMeasures } from '../row/layout';

// Widths close to the row's styles at the default text size, in English.
const PLACEHOLDER = { price: '$888.88', spare: '$8,888.88', change: '▼ \u221288.88%' };
const MEASURES: RowMeasures = { price: 62, spare: 74, change: 66, symbol: 44, name: 62 };

describe('the row layout', () => {
  it('caps the text scale, and never shrinks it below the default', () => {
    expect(rowTextScale(0.85)).toBe(1);
    expect(rowTextScale(1.2)).toBe(1.2);
    expect(rowTextScale(3.1)).toBe(ROW_TEXT_SCALE_CAP);
  });

  it('fits the price column to the widest price with a digit to spare', () => {
    const layout = rowLayout({
      placeholder: PLACEHOLDER,
      windowWidth: 402,
      fontScale: 1,
      measures: MEASURES,
    });
    // While stale, the widest price with the clock's box and 4 points takes 62 + 12 × 1.08 + 4,
    // rounded up to 79.
    expect(layout.priceWidth).toEqual({ live: 74, stale: 79 });
  });

  it('keeps the column while stale when the spare room holds the clock', () => {
    const layout = rowLayout({
      placeholder: PLACEHOLDER,
      windowWidth: 402,
      fontScale: 1,
      measures: { ...MEASURES, spare: 80 },
    });
    expect(layout.priceWidth).toEqual({ live: 80, stale: 80 });
  });

  it('fits the price column to the change when that is wider', () => {
    const layout = rowLayout({
      placeholder: PLACEHOLDER,
      windowWidth: 402,
      fontScale: 1,
      measures: { ...MEASURES, change: 96.4 },
    });
    expect(layout.priceWidth).toEqual({ live: 97, stale: 97 });
  });

  it('keeps 24 points after the sparkline on rows at least 380 wide, and 12 on narrower ones', () => {
    // Rows are the window less two 16-point margins.
    expect(
      rowLayout({ placeholder: PLACEHOLDER, windowWidth: 412, fontScale: 1, measures: MEASURES })
        .sparkline.gapAfter,
    ).toBe(24);
    expect(
      rowLayout({ placeholder: PLACEHOLDER, windowWidth: 411, fontScale: 1, measures: MEASURES })
        .sparkline.gapAfter,
    ).toBe(12);
  });

  it('shows sparklines while the name keeps about eight characters', () => {
    expect(
      rowLayout({ placeholder: PLACEHOLDER, windowWidth: 402, fontScale: 1, measures: MEASURES })
        .sparkline.visible,
    ).toBe(true);
  });

  it('hides sparklines when the identity would be narrower than its minimum', () => {
    // A 360-point window at the cap, with Spanish's wider texts.
    const layout = rowLayout({
      placeholder: PLACEHOLDER,
      windowWidth: 360,
      fontScale: 2,
      measures: { price: 120, spare: 132, change: 96, symbol: 64, name: 84 },
    });
    expect(layout.textScale).toBe(ROW_TEXT_SCALE_CAP);
    expect(layout.sparkline.visible).toBe(false);
  });

  it('measures the identity against the symbol with its star when that is wider than the name', () => {
    // A 375-point window leaves 311 points of content, and 311 - 36 - 12 - 12 - 46 - 12 - 79 = 114
    // for the identity, measured against the stale column so going stale never hides a sparkline:
    // the symbol, 4 points, and the star's box of 14 × 1.08.
    const star = 4 + 14 * 1.08;
    const fits = rowLayout({
      placeholder: PLACEHOLDER,
      windowWidth: 375,
      fontScale: 1,
      measures: { ...MEASURES, symbol: 114 - star - 0.5 },
    });
    expect(fits.sparkline.visible).toBe(true);
    const tooWide = rowLayout({
      placeholder: PLACEHOLDER,
      windowWidth: 375,
      fontScale: 1,
      measures: { ...MEASURES, symbol: 114 - star + 0.5 },
    });
    expect(tooWide.sparkline.visible).toBe(false);
  });
});

describe('tileLayout', () => {
  // The widest symbol in the list and "▲ +88.88%", as measured on a 402-point iPhone.
  const SYMBOL = 54;
  const CHANGE = 68;

  it('keeps the sparklines on a 402-point iPhone for every move', () => {
    expect(tileLayout({ windowWidth: 402, textScale: 1, symbol: SYMBOL, change: CHANGE })).toBe(
      'sparkline',
    );
  });

  it('drops the sparklines first on a narrower phone', () => {
    expect(tileLayout({ windowWidth: 375, textScale: 1, symbol: SYMBOL, change: CHANGE })).toBe(
      'compact',
    );
    expect(tileLayout({ windowWidth: 360, textScale: 1, symbol: SYMBOL, change: CHANGE })).toBe(
      'compact',
    );
  });

  it('stacks the tiles when the text doesn’t fit beside the logo', () => {
    // On a 360 dp phone at 1.3 times, about 95 points beside the 31-point logo.
    expect(tileLayout({ windowWidth: 360, textScale: 1.3, symbol: 70, change: 100 })).toBe(
      'stacked',
    );
  });

  it('grows a stacked tile’s sparkline with the text, and keeps the row’s size side by side', () => {
    expect(tileSparklineScale('stacked', 1.3)).toBe(1.3);
    expect(tileSparklineScale('sparkline', 1.3)).toBe(1);
    expect(tileSparklineScale('compact', 1.2)).toBe(1);
  });

  it('is part of the shared row layout', () => {
    const layout = rowLayout({
      placeholder: PLACEHOLDER,
      windowWidth: 402,
      fontScale: 1,
      measures: { ...MEASURES, symbol: SYMBOL, change: CHANGE },
    });
    expect(layout.tiles).toBe('sparkline');
  });
});

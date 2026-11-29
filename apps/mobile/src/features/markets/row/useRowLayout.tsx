// The layout every row of a list shares, measured once for the list: StockList's rows and the
// gallery's preview use it alike.
import { useState } from 'react';
import { useWindowDimensions } from 'react-native';

import type { ListedAsset } from '@/core/api';
import { getDeviceSettings } from '@/core/i18n';
import { useMaxPriceDigits } from '@/core/realtime';
import { formatPercent, formatPrice } from '@/lib/format';

import { arrowed } from './ChangeLabel';
import {
  PLACEHOLDER_PRICE_DIGITS,
  rowLayout,
  type PlaceholderTexts,
  type RowLayout,
  type RowMeasures,
} from './layout';
import { RowMeasure } from './RowMeasure';

/**
 * The layout every row shares: a price column fitting the widest price in the list with one digit
 * to spare, and whether sparklines fit beside names of at least eight characters. Measured in the
 * rows' own text styles at the current text size and locale; a price wider than the spare room
 * widens every row's column at once.
 */
export function useRowLayout(
  assets: readonly ListedAsset[],
  /** The window width the rows lay out for, when it isn't the device's, as in the gallery. */
  windowWidth?: number,
) {
  const window = useWindowDimensions();
  const width = windowWidth ?? window.width;
  const { fontScale } = window;
  const digits = useMaxPriceDigits(assets.map((asset) => asset.id));
  const [measures, setMeasures] = useState<RowMeasures>();

  const locale = getDeviceSettings().formattingLocale;
  const precision = Math.max(2, ...assets.map((asset) => asset.precision));
  // Tabular figures make every digit as wide as an 8.
  const template = (integerDigits: number) =>
    formatPrice(`${'8'.repeat(integerDigits)}.${'8'.repeat(precision)}`, { locale, precision });
  // Before any price arrives, as while placeholders show, the column assumes the placeholders'
  // prices, so they sit as real rows will.
  const integerDigits = digits > 0 ? digits : PLACEHOLDER_PRICE_DIGITS;
  const priceTemplate = template(integerDigits);
  const spareTemplate = template(integerDigits + 1);
  // The widest rise and the widest fall: the true minus is drawn as wide as the plus sign, and
  // the column fits whichever measures wider.
  const changeTemplate = arrowed(formatPercent('0.8888', { locale }).text, 'up', locale);
  const fallTemplate = arrowed(formatPercent('-0.8888', { locale }).text, 'down', locale);
  const symbols = [...new Set(assets.map((asset) => asset.symbol))];
  // Known before anything is measured, so placeholders draw their price column from the first frame.
  const templates: PlaceholderTexts = {
    price: priceTemplate,
    spare: spareTemplate,
    change: changeTemplate,
  };

  const measure = (
    <RowMeasure
      price={priceTemplate}
      spare={spareTemplate}
      change={changeTemplate}
      fall={fallTemplate}
      symbols={symbols}
      onMeasure={setMeasures}
    />
  );
  const layout: RowLayout | undefined = measures
    ? rowLayout({
        windowWidth: width,
        fontScale,
        measures,
        placeholder: templates,
      })
    : undefined;
  return { layout, templates, measure };
}

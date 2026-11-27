// Measures, out of sight, the texts the row's layout depends on, in the row's own styles at the
// current text size and locale. Text lays out again when either changes, so the measures follow.
import { useEffect, useState } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { ROW_TEXT_SCALE_CAP, type RowMeasures } from './layout';

// About eight characters of a name, in the row's name style. Not shown to anyone.
const NAME_REFERENCE = 'Alphabet';

type Key = keyof RowMeasures;

export function RowMeasure({
  price,
  spare,
  change,
  symbols,
  onMeasure,
}: {
  price: string;
  spare: string;
  change: string;
  symbols: readonly string[];
  onMeasure: (measures: RowMeasures) => void;
}) {
  const [widths, setWidths] = useState<Partial<RowMeasures>>({});
  const report = (key: Key) => (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setWidths((current) => (current[key] === width ? current : { ...current, [key]: width }));
  };

  // Reports once every width is known, and again whenever one changes.
  useEffect(() => {
    const { price: p, spare: sp, change: c, symbol: s, name: n } = widths;
    if (
      p !== undefined &&
      sp !== undefined &&
      c !== undefined &&
      s !== undefined &&
      n !== undefined
    ) {
      onMeasure({ price: p, spare: sp, change: c, symbol: s, name: n });
    }
  }, [widths, onMeasure]);

  // Each measured text reports its width under its own key.
  const onPrice = report('price');
  const onSpare = report('spare');
  const onChange = report('change');
  const onName = report('name');
  const onSymbols = report('symbol');

  return (
    <View
      style={styles.hidden}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={styles.price} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP} onLayout={onPrice}>
        {price}
      </Text>
      <Text style={styles.price} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP} onLayout={onSpare}>
        {spare}
      </Text>
      <Text style={styles.change} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP} onLayout={onChange}>
        {change}
      </Text>
      <Text style={styles.name} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP} onLayout={onName}>
        {NAME_REFERENCE}
      </Text>
      <View style={styles.column} onLayout={onSymbols}>
        {symbols.map((symbol) => (
          <Text key={symbol} style={styles.symbol} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
            {symbol}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  hidden: {
    position: 'absolute',
    top: 0,
    start: 0,
    opacity: 0,
    alignItems: 'flex-start',
  },
  column: { alignItems: 'flex-start' },
  price: theme.typography.priceRow,
  change: theme.typography.changeRow,
  name: theme.typography.rowName,
  symbol: theme.typography.rowSymbol,
}));

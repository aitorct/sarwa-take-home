import { fireEvent, render, screen } from '@testing-library/react-native';

import { formatPrice, formatPriceParts } from '@/lib/format/numbers';

import { RollingNumber } from '../RollingNumber';

const US = { locale: 'en-US', precision: 2 } as const;

function Price({ value, mode = 'up' }: { value: string; mode?: 'up' | 'none' }) {
  return (
    <RollingNumber
      parts={formatPriceParts(value, US)}
      mode={mode}
      accessibilityLabel={formatPrice(value, US)}
    />
  );
}

/** Lays the measured digit out, so the number draws its digit strips. */
async function layOut() {
  const [measure] = screen.getAllByText('0', { includeHiddenElements: true });
  await fireEvent(measure!, 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 10, height: 20 } },
  });
}

/** The first glyph of the digit strips, which only a remount replaces. */
function firstStripGlyph() {
  return screen.getAllByText('0', { includeHiddenElements: true })[1];
}

describe('RollingNumber', () => {
  it('reads as one element whose label is the full price', async () => {
    await render(<Price value="189.23" />);
    expect(screen.getByLabelText('$189.23')).toBeOnTheScreen();
  });

  it('follows a new price', async () => {
    const { rerender } = await render(<Price value="189.23" />);
    await rerender(<Price value="189.24" />);
    expect(screen.getByLabelText('$189.24')).toBeOnTheScreen();
  });

  it('keeps its digit strips mounted through a jump with the same slots', async () => {
    const { rerender } = await render(<Price value="189.23" mode="none" />);
    await layOut();
    const glyph = firstStripGlyph();
    expect(glyph).toBeDefined();

    await rerender(<Price value="174.81" mode="none" />);
    expect(firstStripGlyph()).toBe(glyph);
    expect(screen.getByLabelText('$174.81')).toBeOnTheScreen();

    // A jump that adds a digit mounts the slots afresh, so nothing fades or shifts.
    await rerender(<Price value="1174.81" mode="none" />);
    expect(firstStripGlyph()).not.toBe(glyph);
  });

  it('follows a Spanish price across a new digit and a group separator', async () => {
    const ES = { locale: 'es-ES', precision: 2 } as const;
    const Spanish = ({ value }: { value: string }) => (
      <RollingNumber
        parts={formatPriceParts(value, ES)}
        mode="up"
        accessibilityLabel={formatPrice(value, ES)}
      />
    );
    const { rerender } = await render(<Spanish value="9999.99" />);
    await layOut();
    expect(screen.getByLabelText(formatPrice('9999.99', ES))).toBeOnTheScreen();
    await rerender(<Spanish value="10000.00" />);
    expect(screen.getByLabelText(formatPrice('10000.00', ES))).toBeOnTheScreen();
    expect(formatPrice('10000.00', ES)).toBe('10.000,00\u00a0US$');
  });

  it('hides its glyphs from screen readers', async () => {
    await render(<Price value="189.23" />);
    expect(screen.queryByText('$189.23')).toBeNull();
    expect(screen.queryByText('$189.23', { includeHiddenElements: true })).toBeOnTheScreen();
  });
});

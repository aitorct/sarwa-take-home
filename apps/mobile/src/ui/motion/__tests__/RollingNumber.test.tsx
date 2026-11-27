import { render, screen } from '@testing-library/react-native';

import { formatPrice, formatPriceParts } from '@/lib/format/numbers';

import { RollingNumber } from '../RollingNumber';

const US = { locale: 'en-US', precision: 2 } as const;

function Price({ value }: { value: string }) {
  return (
    <RollingNumber
      parts={formatPriceParts(value, US)}
      mode="up"
      accessibilityLabel={formatPrice(value, US)}
    />
  );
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

  it('hides its glyphs from screen readers', async () => {
    await render(<Price value="189.23" />);
    expect(screen.queryByText('$189.23')).toBeNull();
    expect(screen.queryByText('$189.23', { includeHiddenElements: true })).toBeOnTheScreen();
  });
});

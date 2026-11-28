import { render, screen } from '@testing-library/react-native';

import { SkeletonProvider } from '@/ui/skeleton';

import { PlaceholderRow } from '../skeleton/SkeletonRow';

const TEMPLATES = { price: '$888.88', spare: '$8,888.88', change: '▼ \u221288.88%' };

describe('PlaceholderRow', () => {
  it('draws its price column from the first frame, before the layout is measured', async () => {
    await render(
      <SkeletonProvider state="stopped">
        <PlaceholderRow index={1} templates={TEMPLATES} loadingLabel="Loading" fadeIn={false} />
      </SkeletonProvider>,
    );
    const hidden = { includeHiddenElements: true };
    expect(screen.getByText('$888.88', hidden)).toBeTruthy();
    expect(screen.getByText('▼ \u221288.88%', hidden)).toBeTruthy();
    // The column is as wide as the measured layout will make it: the spare digit's.
    expect(screen.getByText('$8,888.88', hidden)).toBeTruthy();
  });
});

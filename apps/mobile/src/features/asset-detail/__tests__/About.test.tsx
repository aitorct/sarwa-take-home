import { cleanup, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';

import { assetDetailCatalogs } from '../index';
import { About } from '../stats/About';

initI18n({ 'asset-detail': assetDetailCatalogs });

const ARABIC =
  'تصمم أجهزة iPhone وMac وiPad وApple Watch، وتدير خدمات مثل App Store وiCloud وApple Music.';
const ENGLISH = 'Designs the iPhone, Mac, iPad and Apple Watch.';

async function mountAbout(description: string | undefined, language: string | undefined) {
  const { market } = createTestMarket();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MarketProvider market={market}>{children}</MarketProvider>
  );
  await render(
    <About
      description={description}
      language={language}
      failed={false}
      fetching
      onRetry={() => undefined}
    />,
    { wrapper },
  );
}

describe('About', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('lays an Arabic description out right to left, for VoiceOver in Arabic', async () => {
    await mountAbout(ARABIC, 'ar');
    const paragraph = screen.getByText(ARABIC);
    expect(paragraph).toHaveStyle({ direction: 'rtl', writingDirection: 'rtl' });
    expect(paragraph.props.accessibilityLanguage).toBe('ar');
  });

  it('keeps an English fallback left to right, for VoiceOver in English', async () => {
    await mountAbout(ENGLISH, 'en');
    const paragraph = screen.getByText(ENGLISH);
    expect(paragraph).toHaveStyle({ direction: 'ltr', writingDirection: 'ltr' });
    expect(paragraph.props.accessibilityLanguage).toBe('en');
  });

  it('lays a Spanish description out left to right', async () => {
    await mountAbout('Diseña el iPhone.', 'es-MX');
    expect(screen.getByText('Diseña el iPhone.')).toHaveStyle({ direction: 'ltr' });
  });

  it('shows the skeleton while the description loads', async () => {
    await mountAbout(undefined, undefined);
    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
  });
});

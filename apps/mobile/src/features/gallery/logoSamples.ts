// The logos the Logo and Bar title sections show (plan 009, Decision 4): three real ones from the
// market's list, a mark on white, a brand-color icon and a wordmark; one whose file the server
// doesn't have, so it fails with a 404; and a stock with no logo. Until the list arrives, the real
// ones show their monograms.
import { useAssetList } from '@/core/api';

export type LogoSample = { id: string; symbol: string; logoUrl: string | undefined };

export type LogoSampleKey = 'icon' | 'brand' | 'wordmark' | 'failed' | 'missing';

export const LOGO_SAMPLE_KEYS: readonly LogoSampleKey[] = [
  'icon',
  'brand',
  'wordmark',
  'failed',
  'missing',
];

/** The stocks whose logos show each kind of real icon. */
const REAL = { icon: 'META', brand: 'AMZN', wordmark: 'BRK-B' } as const;

/** A file name the server never has, so its request answers 404. */
const ABSENT_FILE = 'GALLERY-00000000.png';

export function useLogoSamples(): Record<LogoSampleKey, LogoSample> {
  const list = useAssetList();
  const real = (id: string): LogoSample => {
    const asset = list.data?.find((item) => item.id === id);
    return { id, symbol: asset?.symbol ?? id, logoUrl: asset?.logoUrl };
  };
  const icon = real(REAL.icon);
  // The failed logo lives next to the real ones, on the same server.
  const failedUrl = icon.logoUrl?.replace(/[^/]+$/, ABSENT_FILE);
  return {
    icon,
    brand: real(REAL.brand),
    wordmark: real(REAL.wordmark),
    failed: { id: 'GALLERY-FAILED', symbol: 'FAIL', logoUrl: failedUrl },
    missing: { id: 'GALLERY-MISSING', symbol: 'NONE', logoUrl: undefined },
  };
}

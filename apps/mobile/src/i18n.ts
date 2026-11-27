// Starts translation with every feature's catalogs. The entry file imports it before Expo Router,
// and core never imports a feature, so the features' catalogs are wired here.
import { initI18n } from '@/core/i18n';
import { assetDetailCatalogs } from '@/features/asset-detail';
import { galleryCatalogs } from '@/features/gallery';
import { marketsCatalogs } from '@/features/markets';
import { watchlistCatalogs } from '@/features/watchlist';

export const featureCatalogs = {
  markets: marketsCatalogs,
  watchlist: watchlistCatalogs,
  'asset-detail': assetDetailCatalogs,
  gallery: galleryCatalogs,
};

initI18n(featureCatalogs);

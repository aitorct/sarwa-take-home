// Starts translation with every feature's catalogs, then matches the layout direction to the
// language and watches for a change of language. The entry file imports it before Expo Router,
// and core never imports a feature, so the features' catalogs are wired here.
import { initI18n, syncLayoutDirection, watchLanguage } from '@/core/i18n';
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

const { language } = initI18n(featureCatalogs);
syncLayoutDirection(language);
watchLanguage(language);

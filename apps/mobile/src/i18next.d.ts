// Typed translation keys: TypeScript checks every key against the English catalogs.
import 'i18next';

import type common from './core/i18n/locales/en.json';
import type assetDetail from './features/asset-detail/locales/en.json';
import type checks from './features/checks/locales/en.json';
import type markets from './features/markets/locales/en.json';
import type watchlist from './features/watchlist/locales/en.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof common;
      markets: typeof markets;
      watchlist: typeof watchlist;
      'asset-detail': typeof assetDetail;
      checks: typeof checks;
    };
  }
}

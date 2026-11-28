import en from './locales/en.json';
import es from './locales/es.json';

/** The feature's English and Spanish catalogs, registered as its i18next namespace. */
export const marketsCatalogs = { en, es };

export { StocksScreen } from './StocksScreen';
export { WatchlistScreen } from './WatchlistScreen';
// For the gallery, which shows the list's parts in their states.
export { Sparkline } from './sparkline/Sparkline';
export { StockList } from './StockList';
export { StockRowsPreview } from './StockRowsPreview';

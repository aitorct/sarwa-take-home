import ar from './locales/ar.json';
import en from './locales/en.json';
import es from './locales/es.json';

/** The feature's English, Spanish and Arabic catalogs, registered as its i18next namespace. */
export const marketsCatalogs = { en, es, ar };

export { StocksScreen } from './StocksScreen';
export { StocksViewportProvider } from './viewport';
export { WatchlistScreen } from './WatchlistScreen';
// For the gallery, which shows the list's parts in their states.
export { Sparkline } from './sparkline/Sparkline';
export { StockList } from './StockList';
export { StockRowsPreview } from './StockRowsPreview';
export { MovesPreview } from './moves/MovesPreview';
export { previewSize, RowPreview } from './preview/RowPreview';
export { WatchlistList } from './watchlist/WatchlistList';
export type { LeavingPhase } from './watchlist/leaving';
export { RemovalContext, type Removal } from './watchlist/removal';

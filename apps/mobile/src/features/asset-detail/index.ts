import ar from './locales/ar.json';
import en from './locales/en.json';
import es from './locales/es.json';

/** The feature's English, Spanish and Arabic catalogs, registered as its i18next namespace. */
export const assetDetailCatalogs = { en, es, ar };

export { AssetDetailScreen } from './AssetDetailScreen';
export { RANGES, useRangeOptions, type RangeKey } from './rangeOptions';
// For the gallery, which shows the detail screen's parts in their states.
export { ChartPlaceholder } from './chart/ChartPlaceholder';
export { preparePoints } from './chart/prepare';
export { PriceChart } from './chart/PriceChart';
export { CHART_POINTS, extremes, resample, type ChartPoint } from './chart/resample';
export { useScrubStore } from './chart/scrub';
export { titleOptions } from './DetailChrome';
export { DetailTitle, TITLE_LOGO_SIZE } from './DetailTitle';
export { PriceHeader } from './header/PriceHeader';
export { DetailSkeleton } from './skeleton/DetailSkeleton';
export { About } from './stats/About';
export { StatTiles } from './stats/StatTiles';

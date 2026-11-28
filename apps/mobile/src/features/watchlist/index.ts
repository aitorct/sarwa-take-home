import en from './locales/en.json';
import es from './locales/es.json';

/** The feature's English and Spanish catalogs, registered as its i18next namespace. */
export const watchlistCatalogs = { en, es };

export { HeaderStar } from './HeaderStar';
export { useHeaderStar } from './useHeaderStar';
export { HoldWatched } from './HoldWatched';
export { toggleWatched, useIsWatched, useWatchedIds, watchlistStore } from './store';
export { FrozenWatched, useIsLeavingRow, useShowsWatched } from './frozen';
export { WatchedStar } from './WatchedStar';
export { WatchSwipe } from './WatchSwipe';

// The development-only component gallery. Each plan adds its shared components to it.
import ar from './locales/ar.json';
import en from './locales/en.json';
import es from './locales/es.json';

/** The feature's English, Spanish and Arabic catalogs, registered as its i18next namespace. */
export const galleryCatalogs = { en, es, ar };

export { BarTitleScreen } from './BarTitleScreen';
export { GalleryScreen } from './GalleryScreen';

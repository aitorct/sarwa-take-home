// Plan 003's development-only checks. The last code commit of plan 003 removes this feature.
import en from './locales/en.json';
import es from './locales/es.json';

/** The feature's English and Spanish catalogs, registered as its i18next namespace. */
export const checksCatalogs = { en, es };

export { ChecksScreen } from './ChecksScreen';
export { SampleCapsule } from './SampleCapsule';

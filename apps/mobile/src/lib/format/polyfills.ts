// FormatJS's Intl polyfills, loaded by the app's entry file before any formatting, and by Jest's
// setup, so tests run the same NumberFormat as the devices. Record 0009 explains the choice.
//
// The order matters, because each polyfill builds on the ones above it. getCanonicalLocales,
// Locale and PluralRules load only where FormatJS detects they're missing, which on Hermes is
// always for Locale and PluralRules. NumberFormat replaces the platform's on both platforms.
// Each supported formatting locale in ./locales.ts needs its data here. Arabic's plural rules
// come from `ar`, which i18next asks for and which has no regional file; its numbers from `ar-AE`,
// which is complete on its own, so `ar` isn't loaded too.
import '@formatjs/intl-getcanonicallocales/polyfill.js';
import '@formatjs/intl-locale/polyfill.js';
import '@formatjs/intl-pluralrules/polyfill.js';
import '@formatjs/intl-pluralrules/locale-data/en.js';
import '@formatjs/intl-pluralrules/locale-data/es.js';
import '@formatjs/intl-pluralrules/locale-data/ar.js';
import '@formatjs/intl-numberformat/polyfill-force.js';
import '@formatjs/intl-numberformat/locale-data/en.js';
import '@formatjs/intl-numberformat/locale-data/es.js';
import '@formatjs/intl-numberformat/locale-data/ar-AE.js';

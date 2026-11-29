import { getCalendars, getLocales } from 'expo-localization';
import i18next, { type Resource, type ResourceLanguage } from 'i18next';
import { initReactI18next } from 'react-i18next';

import commonAr from './locales/ar.json';
import commonEn from './locales/en.json';
import commonEs from './locales/es.json';
import { LANGUAGES, resolveLocaleSettings, type Language, type LocaleSettings } from './resolve';

/** A namespace's catalogs, one per language. Each feature exports its own. */
export type Catalogs = Record<Language, ResourceLanguage>;

export type DeviceSettings = LocaleSettings & {
  /** The device's clock: true for 12-hour time, undefined when the device doesn't say. */
  hour12: boolean | undefined;
};

let settings: DeviceSettings | undefined;

/**
 * Starts i18next synchronously with the bundled catalogs, in the device's language. The entry
 * file calls it with every feature's catalogs, before any route renders.
 */
export function initI18n(featureCatalogs: Record<string, Catalogs>): DeviceSettings {
  const localeSettings = resolveLocaleSettings(getLocales());
  const uses24hourClock = getCalendars()[0]?.uses24hourClock;
  settings = {
    ...localeSettings,
    hour12: uses24hourClock == null ? undefined : !uses24hourClock,
  };

  const namespaces: Record<string, Catalogs> = {
    common: { en: commonEn, es: commonEs, ar: commonAr },
    ...featureCatalogs,
  };
  const resources: Resource = {};
  for (const language of LANGUAGES) {
    const languageResources: Record<string, ResourceLanguage> = {};
    for (const [namespace, catalogs] of Object.entries(namespaces)) {
      languageResources[namespace] = catalogs[language];
    }
    resources[language] = languageResources;
  }

  // i18next's documented setup. Its named `use` export would read as a React hook to lint.
  // eslint-disable-next-line import/no-named-as-default-member
  void i18next.use(initReactI18next).init({
    resources,
    lng: settings.language,
    fallbackLng: 'en',
    ns: Object.keys(namespaces),
    defaultNS: 'common',
    initAsync: false,
    interpolation: { escapeValue: false },
  });
  return settings;
}

/** The language, formatting locale and clock setting resolved at startup. */
export function getDeviceSettings(): DeviceSettings {
  if (!settings) throw new Error('initI18n has not run yet. The entry file starts it.');
  return settings;
}

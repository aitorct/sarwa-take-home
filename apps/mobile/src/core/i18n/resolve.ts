import {
  DEFAULT_FORMATTING_LOCALES,
  isFormattingLocale,
  type FormattingLocale,
} from '@/lib/format/locales';

/** The languages the app has catalogs for. English is the fallback. */
export const LANGUAGES = ['en', 'es'] as const;
export type Language = (typeof LANGUAGES)[number];

export type DeviceLocale = { languageTag: string; languageCode: string | null };

export type LocaleSettings = {
  language: Language;
  /** The locale numbers and dates format in, from the supported list in lib/format. */
  formattingLocale: FormattingLocale;
};

function isLanguage(code: string | null): code is Language {
  return code !== null && (LANGUAGES as readonly string[]).includes(code);
}

/**
 * Picks the language and the formatting locale from the device's preferred locales, in order.
 * The first locale whose language has a catalog sets the language, and English otherwise. That
 * same locale sets the formatting locale when it's supported; otherwise the language's default
 * does, so es-MX formats as es-ES and a German phone in English formats as en-US.
 */
export function resolveLocaleSettings(deviceLocales: readonly DeviceLocale[]): LocaleSettings {
  const match = deviceLocales.find((locale) => isLanguage(locale.languageCode));
  if (!match || !isLanguage(match.languageCode)) {
    return { language: 'en', formattingLocale: DEFAULT_FORMATTING_LOCALES.en };
  }
  const language = match.languageCode;
  return {
    language,
    formattingLocale: isFormattingLocale(match.languageTag)
      ? match.languageTag
      : DEFAULT_FORMATTING_LOCALES[language],
  };
}

/**
 * The formatting locales the app ships data for. Numbers and dates follow the device's locale
 * when it's on this list. Adding one, such as es-MX, adds its data in ./polyfills.ts and an
 * entry here, with no change to the formatters or their callers.
 *
 * Arabic has one: ar-AE with the Latin numbering system, so every Arabic phone, whatever its
 * region, writes Western digits (record 0014). The `nu` key is part of the tag, so every Intl
 * object built from it gets it.
 */
export const FORMATTING_LOCALES = ['en-US', 'es-ES', 'ar-AE-u-nu-latn'] as const;

export type FormattingLocale = (typeof FORMATTING_LOCALES)[number];

/** The formatting locale each catalog language uses when the device's locale isn't supported. */
export const DEFAULT_FORMATTING_LOCALES = {
  en: 'en-US',
  es: 'es-ES',
  ar: 'ar-AE-u-nu-latn',
} as const satisfies Record<string, FormattingLocale>;

export function isFormattingLocale(tag: string): tag is FormattingLocale {
  return (FORMATTING_LOCALES as readonly string[]).includes(tag);
}

const RIGHT_TO_LEFT: readonly FormattingLocale[] = ['ar-AE-u-nu-latn'];

/** Whether a locale's text reads right to left, so its values need fixed directions. */
export function isRightToLeft(locale: FormattingLocale): boolean {
  return RIGHT_TO_LEFT.includes(locale);
}

/**
 * The formatting locales the app ships data for. Numbers and dates follow the device's locale
 * when it's on this list. Adding one, such as es-MX, adds its data in ./polyfills.ts and an
 * entry here, with no change to the formatters or their callers.
 */
export const FORMATTING_LOCALES = ['en-US', 'es-ES'] as const;

export type FormattingLocale = (typeof FORMATTING_LOCALES)[number];

/** The formatting locale each catalog language uses when the device's locale isn't supported. */
export const DEFAULT_FORMATTING_LOCALES = {
  en: 'en-US',
  es: 'es-ES',
} as const satisfies Record<string, FormattingLocale>;

export function isFormattingLocale(tag: string): tag is FormattingLocale {
  return (FORMATTING_LOCALES as readonly string[]).includes(tag);
}

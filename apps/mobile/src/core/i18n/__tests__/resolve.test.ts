import { resolveLocaleSettings, type DeviceLocale } from '../resolve';

function device(...tags: string[]): DeviceLocale[] {
  return tags.map((languageTag) => ({ languageTag, languageCode: languageTag.split('-')[0]! }));
}

describe('resolveLocaleSettings', () => {
  it.each([
    ['a phone in Spain', device('es-ES'), 'es', 'es-ES'],
    ['a phone set to Spanish in Mexico', device('es-MX'), 'es', 'es-ES'],
    ['a phone in the US', device('en-US'), 'en', 'en-US'],
    ['a phone set to English in the UK', device('en-GB'), 'en', 'en-US'],
    ['a German phone that prefers Spanish second', device('de-DE', 'es-ES'), 'es', 'es-ES'],
    ['a German phone with no other language', device('de-DE'), 'en', 'en-US'],
    ['a device that reports no locale', device(), 'en', 'en-US'],
    ['a phone in the UAE', device('ar-AE'), 'ar', 'ar-AE-u-nu-latn'],
    ['a phone set to Arabic with no region', device('ar'), 'ar', 'ar-AE-u-nu-latn'],
    ['a Hebrew phone, which has no catalog', device('he-IL'), 'en', 'en-US'],
  ])('%s', (_name, locales, language, formattingLocale) => {
    expect(resolveLocaleSettings(locales)).toEqual({ language, formattingLocale });
  });

  it('ignores a locale with no language code', () => {
    expect(resolveLocaleSettings([{ languageTag: 'und', languageCode: null }])).toEqual({
      language: 'en',
      formattingLocale: 'en-US',
    });
  });
});

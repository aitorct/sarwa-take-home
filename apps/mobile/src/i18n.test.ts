import i18next, { changeLanguage, t } from 'i18next';

import commonAr from './core/i18n/locales/ar.json';
import commonEn from './core/i18n/locales/en.json';
import commonEs from './core/i18n/locales/es.json';
import { featureCatalogs } from './i18n';

type Catalog = { [key: string]: string | Catalog };

function keysOf(catalog: Catalog, prefix = ''): string[] {
  return Object.entries(catalog).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : keysOf(value, `${prefix}${key}.`),
  );
}

// Arabic has all six of CLDR's plural forms; English has two.
const ARABIC_PLURAL_FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'];
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

/** Each key once, with plural forms grouped under their base key. */
function groupedKeys(catalog: Catalog): string[] {
  return [...new Set(keysOf(catalog).map((key) => key.replace(PLURAL_SUFFIX, '')))].sort();
}

const namespaces = {
  common: { en: commonEn, es: commonEs, ar: commonAr },
  ...featureCatalogs,
};

describe('catalogs', () => {
  it.each(Object.entries(namespaces))(
    '%s has the same keys in English and Spanish',
    (_name, catalogs) => {
      const english = keysOf(catalogs.en as Catalog);
      // Spanish plurals add a "many" form, used for large round numbers, that English doesn't have.
      const spanish = keysOf(catalogs.es as Catalog).filter((key) => !key.endsWith('_many'));
      expect(spanish.sort()).toEqual(english.sort());
    },
  );

  it('gives every Spanish "many" form a matching "other" form', () => {
    for (const catalogs of Object.values(namespaces)) {
      const spanish = keysOf(catalogs.es as Catalog);
      for (const key of spanish.filter((k) => k.endsWith('_many'))) {
        expect(spanish).toContain(key.replace(/_many$/, '_other'));
      }
    }
  });

  it.each(Object.entries(namespaces))(
    '%s has the same keys in English and Arabic, once plural forms are grouped',
    (_name, catalogs) => {
      expect(groupedKeys(catalogs.ar as Catalog)).toEqual(groupedKeys(catalogs.en as Catalog));
    },
  );

  it('gives every Arabic plural all six forms', () => {
    for (const catalogs of Object.values(namespaces)) {
      const arabic = keysOf(catalogs.ar as Catalog);
      // English's plurals decide which keys are plurals, so one written in Arabic as a single key
      // still fails here.
      const plurals = new Set(
        keysOf(catalogs.en as Catalog)
          .filter((key) => PLURAL_SUFFIX.test(key))
          .map((key) => key.replace(PLURAL_SUFFIX, '')),
      );
      for (const base of plurals) {
        for (const form of ARABIC_PLURAL_FORMS) expect(arabic).toContain(`${base}_${form}`);
      }
    }
  });
});

describe('translation', () => {
  afterEach(async () => {
    await changeLanguage('en');
  });

  it('starts in the device language, English under the test mock', () => {
    expect(i18next.language).toBe('en');
    expect(t('markets:title')).toBe('Stocks');
  });

  it.each([
    ['en', 1, '1 month'],
    ['en', 3, '3 months'],
    ['es', 1, '1 mes'],
    ['es', 3, '3 meses'],
  ] as const)('plural rules: %s, %s', async (language, count, expected) => {
    await changeLanguage(language);
    expect(t('asset-detail:range.spoken.month', { count })).toBe(expected);
  });

  it('uses the Spanish tab titles', async () => {
    await changeLanguage('es');
    expect(t('markets:title')).toBe('Acciones');
    expect(t('watchlist:title')).toBe('Favoritos');
  });

  it.each([
    [0, '0 شهر'],
    [1, 'شهر واحد'],
    [2, 'شهران'],
    [3, '3 أشهر'],
    [11, '11 شهرًا'],
    [100, '100 شهر'],
  ] as const)('Arabic plural rules: %s', async (count, expected) => {
    await changeLanguage('ar');
    expect(t('asset-detail:range.spoken.month', { count })).toBe(expected);
  });

  it('uses the Arabic tab titles', async () => {
    await changeLanguage('ar');
    expect(t('markets:title')).toBe('الأسهم');
    expect(t('watchlist:title')).toBe('قائمة المراقبة');
  });
});

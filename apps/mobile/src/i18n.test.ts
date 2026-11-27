import i18next, { changeLanguage, t } from 'i18next';

import commonEn from './core/i18n/locales/en.json';
import commonEs from './core/i18n/locales/es.json';
import { featureCatalogs } from './i18n';

type Catalog = { [key: string]: string | Catalog };

function keysOf(catalog: Catalog, prefix = ''): string[] {
  return Object.entries(catalog).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : keysOf(value, `${prefix}${key}.`),
  );
}

const namespaces = {
  common: { en: commonEn, es: commonEs },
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
});

import {
  formatChange,
  formatCompactCurrency,
  formatNumber,
  formatPercent,
  formatPrice,
  formatPriceParts,
  MINUS,
} from '../numbers';
import { inReadingOrder, isolated } from '../bidi';
import { isRightToLeft } from '../locales';
import { FORMAT_CASES, normalizeSpaces } from '../__fixtures__/cases';

const AR = 'ar-AE-u-nu-latn';

describe('the Intl polyfill', () => {
  it('replaces NumberFormat, as on the devices', () => {
    expect((Intl.NumberFormat as unknown as { polyfilled?: boolean }).polyfilled).toBe(true);
  });
});

describe('formatting', () => {
  it.each(FORMAT_CASES.map((c) => [c.name, c] as const))('%s', (_name, formatCase) => {
    expect(normalizeSpaces(formatCase.run())).toBe(formatCase.expected);
  });
});

describe('tone', () => {
  it.each([
    ['0.0125', 'up'],
    ['-0.0125', 'down'],
    ['-0.00001', 'neutral'],
    ['0.00004', 'neutral'],
  ] as const)('percent %s is %s', (ratio, tone) => {
    expect(formatPercent(ratio, { locale: 'en-US' }).tone).toBe(tone);
  });

  it('drops the sign when asked, keeping the tone, as spoken text does', () => {
    expect(formatPercent('-0.0041', { locale: 'en-US', signed: false })).toMatchObject({
      text: '0.41%',
      tone: 'down',
    });
    expect(normalizeSpaces(formatPercent('0.0125', { locale: 'es-ES', signed: false }).text)).toBe(
      '1,25 %',
    );
  });

  it('reads the sign from the parts, not the characters', () => {
    const { parts, tone } = formatChange('-2.31', { locale: 'es-ES', precision: 2 });
    expect(parts.some((part) => part.type === 'minusSign')).toBe(true);
    expect(tone).toBe('down');
  });
});

describe('the minus sign', () => {
  it('writes every negative with the true minus, U+2212', () => {
    expect(MINUS).toBe('\u2212');
    expect(formatChange('-2.31', { locale: 'en-US', precision: 2 }).text).toBe('\u2212$2.31');
    expect(normalizeSpaces(formatChange('-2.31', { locale: 'es-ES', precision: 2 }).text)).toBe(
      '\u22122,31 US$',
    );
    expect(formatPercent('-0.0125', { locale: 'en-US' }).text).toBe('\u22121.25%');
    expect(normalizeSpaces(formatPercent('-0.1234', { locale: 'es-ES' }).text)).toBe(
      '\u221212,34 %',
    );
    expect(formatPrice('-1.5', { locale: 'en-US', precision: 2 })).toBe('\u2212$1.50');
    expect(formatCompactCurrency('-2950000000000', { locale: 'en-US' })).toBe('\u2212$2.95T');
    expect(formatNumber(-2.5, { locale: 'en-US', fractionDigits: 1 })).toBe('\u22122.5');
  });

  it('keeps the minus sign as its own part, so the tone still reads it', () => {
    const { parts, tone } = formatChange('-2.31', { locale: 'en-US', precision: 2 });
    expect(parts.find((part) => part.type === 'minusSign')?.value).toBe(MINUS);
    expect(parts.map((part) => part.value).join('')).not.toContain('-');
    expect(tone).toBe('down');
  });

  it('shows no sign on a value that rounds to zero', () => {
    expect(formatPercent('-0.00001', { locale: 'en-US' }).text).toBe('0.00%');
    expect(formatChange('-0.001', { locale: 'en-US', precision: 2 }).text).toBe('$0.00');
  });
});

describe('price parts', () => {
  it('splits a price into the parts the rolling digits use', () => {
    const parts = formatPriceParts('1234.56', { locale: 'en-US', precision: 2 });
    expect(parts.map((part) => part.type)).toEqual([
      'currency',
      'integer',
      'group',
      'integer',
      'decimal',
      'fraction',
    ]);
  });

  it('puts the currency after the number in Spain', () => {
    const parts = formatPriceParts('10000.01', { locale: 'es-ES', precision: 2 });
    expect(parts.at(-1)?.type).toBe('currency');
    expect(parts.filter((part) => part.type === 'group')).toHaveLength(1);
  });

  it('gives the rolling digits Arabic parts with Western digits and no marks or empty parts', () => {
    const parts = formatPriceParts('-1234.5', { locale: AR, precision: 2 });
    expect(parts.map((part) => [part.type, normalizeSpaces(part.value)])).toEqual([
      ['minusSign', MINUS],
      ['integer', '1'],
      ['group', ','],
      ['integer', '234'],
      ['decimal', '.'],
      ['fraction', '50'],
      ['literal', ' '],
      ['currency', 'US$'],
    ]);
  });
});

describe('right-to-left text', () => {
  it('keeps the tone of an isolated Arabic value from its parts', () => {
    const fall = formatChange('-2.31', { locale: AR, precision: 2 });
    expect(fall.tone).toBe('down');
    expect(fall.parts.map((part) => part.value).join('')).not.toMatch(/[\u200E\u200F\u2066\u2069]/);
  });

  it('drops the sign of an unsigned Arabic percentage, keeping it a block', () => {
    expect(normalizeSpaces(formatPercent('-0.0125', { locale: AR, signed: false }).text)).toBe(
      '\u20661.25%\u2069',
    );
  });

  it('keeps the minus of a negative compact amount left of its digits in Arabic', () => {
    expect(normalizeSpaces(formatCompactCurrency('-2950000000', { locale: AR }))).toBe(
      '\u2066\u22122.95\u2069 مليار \u2066US$\u2069',
    );
  });

  it('reads composed Arabic lines from the right, and isolates names from another script', () => {
    expect(inReadingOrder('▲ +1.25%', AR)).toBe('\u200F▲ +1.25%');
    expect(isolated('Apple Inc.', AR)).toBe('\u2068Apple Inc.\u2069');
  });

  it('leaves English and Spanish text as it is', () => {
    for (const locale of ['en-US', 'es-ES'] as const) {
      expect(isRightToLeft(locale)).toBe(false);
      expect(inReadingOrder('▲ +1.25%', locale)).toBe('▲ +1.25%');
      expect(isolated('Apple Inc.', locale)).toBe('Apple Inc.');
    }
    expect(isRightToLeft(AR)).toBe(true);
  });
});

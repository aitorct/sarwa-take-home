import { formatChange, formatPercent, formatPriceParts } from '../numbers';
import { FORMAT_CASES, normalizeSpaces } from '../__fixtures__/cases';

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
});

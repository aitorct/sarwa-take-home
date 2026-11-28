import { formatPercent } from '@/lib/format';

import { change, changeRatio, direction, midpoint, percentHundredths } from '../decimal';

describe('change', () => {
  it.each([
    ['a rise', '189.23', '186.92', '2.31'],
    ['a fall', '186.92', '189.23', '-2.31'],
    ['an unchanged price', '189.23', '189.23', '0.00'],
    ['a value ending in 5 at the rounding digit', '100.05', '100.00', '0.05'],
    ['a tiny fall', '199.99', '200.00', '-0.01'],
    ['four decimals', '0.1234', '0.1200', '0.0034'],
    ['eight decimals', '60000.12345678', '59000.00000000', '1000.12345678'],
    ['a whole-number price', '1000', '999', '1'],
  ])('%s', (_name, price, reference, expected) => {
    expect(change(price, reference)).toBe(expected);
  });

  it('never returns negative zero', () => {
    expect(change('0.00', '0.00')).toBe('0.00');
    expect(change('-0.50', '-0.50')).toBe('0.00');
  });
});

describe('changeRatio', () => {
  it.each([
    ['a rise of 1.25%', '202.50', '200.00', '0.0125'],
    ['a fall of 1.25%', '197.50', '200.00', '-0.0125'],
    ['an unchanged price', '200.00', '200.00', '0'],
    ['a ratio below 1e-7, in plain notation', '1.00000001', '1.00000000', '0.00000001'],
    ['a repeating ratio, to 20 decimal places', '1.00', '3.00', '-0.66666666666666666667'],
  ])('%s', (_name, price, reference, expected) => {
    expect(changeRatio(price, reference)).toBe(expected);
  });

  it('is undefined for a zero reference', () => {
    expect(changeRatio('1.00', '0.00')).toBeUndefined();
  });

  it('gives a tone from the rounded, displayed value', () => {
    const percent = (price: string, reference: string) =>
      formatPercent(changeRatio(price, reference)!, { locale: 'en-US' });
    // 0.005% rounds half away from zero, to 0.01%.
    expect(percent('200.01', '200.00')).toMatchObject({ text: '+0.01%', tone: 'up' });
    expect(percent('199.99', '200.00')).toMatchObject({ text: '\u22120.01%', tone: 'down' });
    // A change too small to show is neutral, with no sign.
    expect(percent('100000.01', '100000.00')).toMatchObject({ text: '0.00%', tone: 'neutral' });
    expect(percent('99999.99', '100000.00')).toMatchObject({ text: '0.00%', tone: 'neutral' });
    expect(percent('200.00', '200.00')).toMatchObject({ text: '0.00%', tone: 'neutral' });
  });
});

describe('direction', () => {
  it.each([
    ['189.23', '189.24', 'up'],
    ['189.23', '189.22', 'down'],
    ['189.23', '189.23', 'none'],
    ['9.99', '10.00', 'up'],
    ['0.00000001', '0.00000002', 'up'],
  ] as const)('from %s to %s is %s', (previous, next, expected) => {
    expect(direction(previous, next)).toBe(expected);
  });
});

describe('strict mode', () => {
  it('throws on a JavaScript number instead of losing digits', () => {
    expect(() => change(189.23 as unknown as string, '1.00')).toThrow(TypeError);
  });
});

describe('midpoint', () => {
  it.each([
    ['two prices', '100.00', '103.00', '101.50'],
    ['a half cent, rounding half up', '100.00', '100.01', '100.01'],
    ['a fall', '103.00', '100.00', '101.50'],
    ['four decimals', '0.1200', '0.1203', '0.1202'],
    ['different decimals', '1.5', '2.25', '1.88'],
  ])('%s', (_name, a, b, expected) => {
    expect(midpoint(a, b)).toBe(expected);
  });
});

describe('percentHundredths', () => {
  it.each([
    ['a rise', '0.031499', 315],
    ['a fall', '-0.0208', -208],
    ['a half rounds away from zero, up', '0.00005', 1],
    ['a half rounds away from zero, down', '-0.00005', -1],
    ['a change too small to show', '0.00004', 0],
    ['a fall too small to show, with no negative zero', '-0.00004', 0],
  ])('%s: %s is %s', (_name, ratio, hundredths) => {
    expect(percentHundredths(ratio)).toBe(hundredths);
  });

  it('agrees with the percentage the rows display', () => {
    for (const ratio of ['0.0314999', '0.03145', '-0.12345', '0.00995']) {
      const shown = formatPercent(ratio, { locale: 'en-US', signed: false }).text;
      const sign = ratio.startsWith('-') ? -1 : 1;
      expect(percentHundredths(ratio)).toBe(
        sign * Math.round(Number(shown.replace('%', '')) * 100),
      );
    }
  });
});

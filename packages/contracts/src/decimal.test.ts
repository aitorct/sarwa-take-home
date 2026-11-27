import { describe, expect, it } from 'vitest';

import {
  compareDecimals,
  Decimal,
  decimalPlaces,
  hasPrecision,
  Price,
  WholeAmount,
} from './decimal.ts';

describe('Decimal', () => {
  it.each(['0', '189.23', '-1.5', '0.00000123', '2950000000000', '189.20', '0.00'])(
    'accepts %s',
    (value) => {
      expect(Decimal.safeParse(value).success).toBe(true);
    },
  );

  it.each([
    '1e5',
    '1,000.00',
    '+1',
    '1.',
    '.5',
    '01',
    '-0',
    '-0.00',
    ' 1',
    '1 ',
    '',
    'NaN',
    '1.2.3',
    '$1',
  ])('rejects %j', (value) => {
    expect(Decimal.safeParse(value).success).toBe(false);
  });

  it('rejects numbers, which lose digits as floats', () => {
    expect(Decimal.safeParse(189.23).success).toBe(false);
  });
});

describe('Price and WholeAmount', () => {
  it('Price accepts zero and positive decimals, and rejects negative ones', () => {
    expect(Price.safeParse('0.00').success).toBe(true);
    expect(Price.safeParse('189.23').success).toBe(true);
    expect(Price.safeParse('-1.50').success).toBe(false);
  });

  it('WholeAmount rejects a fraction', () => {
    expect(WholeAmount.safeParse('2950000000000').success).toBe(true);
    expect(WholeAmount.safeParse('2950000000000.5').success).toBe(false);
  });
});

describe('decimalPlaces and hasPrecision', () => {
  it('counts the digits after the dot, trailing zeros included', () => {
    expect(decimalPlaces('189')).toBe(0);
    expect(decimalPlaces('189.20')).toBe(2);
    expect(decimalPlaces('0.00000123')).toBe(8);
  });

  it('requires exactly the precision', () => {
    expect(hasPrecision('189.20', 2)).toBe(true);
    expect(hasPrecision('189.2', 2)).toBe(false);
    expect(hasPrecision('189.200', 2)).toBe(false);
    expect(hasPrecision('0.1234', 4)).toBe(true);
  });
});

describe('compareDecimals', () => {
  it.each([
    ['189.23', '189.23', 0],
    ['189.20', '189.2', 0],
    ['189.22', '189.23', -1],
    ['9.99', '10.00', -1],
    ['1000.01', '999.99', 1],
    ['0.00000123', '0.0000012', 1],
    ['12345678901234567890.1', '12345678901234567890.09', 1],
    ['-1.5', '2', -1],
    ['2', '-1.5', 1],
    ['-2', '-1', -1],
    ['-1.50', '-1.5', 0],
    ['-0.01', '0.00', -1],
    ['-0.00', '0', 0],
  ])('compares %s with %s', (a, b, sign) => {
    expect(Math.sign(compareDecimals(a, b))).toBe(sign);
  });
});

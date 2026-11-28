import { preparePoint, preparePoints, type PrepareOptions } from '../chart/prepare';
import type { ChartPoint } from '../chart/resample';

// 2026-11-26 14:31 UTC, a Thursday.
const TS = Date.UTC(2026, 10, 26, 14, 31);

function point(price: string, ts = TS): ChartPoint {
  return { ts, price, value: Number(price) };
}

const US: PrepareOptions = {
  range: '1D',
  precision: 2,
  locale: 'en-US',
  hour12: true,
  timeZone: 'UTC',
};
const ES: PrepareOptions = { ...US, locale: 'es-ES', hour12: false };

describe('preparePoints', () => {
  it('measures each point from the first, in en-US', () => {
    const [first, second] = preparePoints([point('185.11'), point('186.20')], US);
    expect(first).toEqual({
      raw: '185.11',
      price: '$185.11',
      change: '$0.00',
      percent: '0.00%',
      spokenPercent: '0.00%',
      tone: 'neutral',
      time: '2:31 PM',
    });
    expect(second).toMatchObject({
      price: '$186.20',
      change: '+$1.09',
      percent: '+0.59%',
      spokenPercent: '0.59%',
      tone: 'up',
    });
  });

  it('formats es-ES', () => {
    const [, second] = preparePoints([point('186.20'), point('185.11')], ES);
    expect(second).toMatchObject({
      // Spain's formats put a no-break space before the currency and the percent sign.
      price: '185,11\u00a0US$',
      change: '\u22121,09\u00a0US$',
      percent: '\u22120,59\u00a0%',
      tone: 'down',
      time: '14:31',
    });
  });

  it('keeps a change that rounds to 0.00% neutral, with its sign on the amount', () => {
    const [, second] = preparePoints([point('2000.00'), point('2000.01')], US);
    expect(second).toMatchObject({ change: '+$0.01', percent: '0.00%', tone: 'neutral' });
  });

  it('reads each range at its own precision of time', () => {
    const at = (range: PrepareOptions['range']) =>
      preparePoint(point('1.00'), '1.00', { ...US, range }).time;
    expect(at('1D')).toBe('2:31 PM');
    expect(at('1W')).toBe('Thu 2:31 PM');
    expect(at('1M')).toBe('Nov 26');
    expect(at('3M')).toBe('Nov 26');
    expect(at('1Y')).toBe('Nov 2026');
    expect(at('5Y')).toBe('Nov 2026');
  });

  it('keeps four decimals', () => {
    const [, second] = preparePoints([point('0.1200'), point('0.1234')], { ...US, precision: 4 });
    expect(second).toMatchObject({ price: '$0.1234', change: '+$0.0034', percent: '+2.83%' });
  });

  it('reads no percent from a zero first price', () => {
    const [, second] = preparePoints([point('0.00'), point('1.00')], US);
    expect(second).toMatchObject({ percent: '', tone: 'neutral' });
  });
});

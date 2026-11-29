import { formatChange, formatPercent } from '@/lib/format';

import { changeText } from '../header/PriceHeader';

const NBSP = '\u00A0';
const US = 'en-US';
const AR = 'ar-AE-u-nu-latn';

describe('the change line', () => {
  it('leads with the arrow of its tone', () => {
    expect(changeText({ change: '+$1.25', percent: '+0.67%', tone: 'up' }, US)).toBe(
      `▲${NBSP}+$1.25${NBSP}(+0.67%)`,
    );
    expect(changeText({ change: '\u2212$1.25', percent: '\u22120.67%', tone: 'down' }, US)).toBe(
      `▼${NBSP}\u2212$1.25${NBSP}(\u22120.67%)`,
    );
  });

  it('shows no arrow when the percent rounds to zero, as "+$0.01 (0.00%)"', () => {
    expect(changeText({ change: '+$0.01', percent: '0.00%', tone: 'neutral' }, US)).toBe(
      `+$0.01${NBSP}(0.00%)`,
    );
  });

  it('shows the amount alone with no percent', () => {
    expect(changeText({ change: '+$1.25', percent: '', tone: 'up' }, US)).toBe('+$1.25');
  });

  it('reads from the right in Arabic, with each value a left-to-right block', () => {
    const change = formatChange('2.31', { locale: AR, precision: 2 }).text;
    const percent = formatPercent('0.0125', { locale: AR }).text;
    expect(changeText({ change, percent, tone: 'up' }, AR)).toBe(
      `\u200F▲${NBSP}\u2066+2.31${NBSP}US$\u2069${NBSP}(\u2066+1.25%\u2069)`,
    );
  });
});

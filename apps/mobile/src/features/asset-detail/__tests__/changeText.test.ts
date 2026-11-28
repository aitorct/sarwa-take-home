import { changeText } from '../header/PriceHeader';

const NBSP = ' ';

describe('the change line', () => {
  it('leads with the arrow of its tone', () => {
    expect(changeText({ change: '+$1.25', percent: '+0.67%', tone: 'up' })).toBe(
      `▲${NBSP}+$1.25${NBSP}(+0.67%)`,
    );
    expect(changeText({ change: '\u2212$1.25', percent: '\u22120.67%', tone: 'down' })).toBe(
      `▼${NBSP}\u2212$1.25${NBSP}(\u22120.67%)`,
    );
  });

  it('shows no arrow when the percent rounds to zero, as "+$0.01 (0.00%)"', () => {
    expect(changeText({ change: '+$0.01', percent: '0.00%', tone: 'neutral' })).toBe(
      `+$0.01${NBSP}(0.00%)`,
    );
  });

  it('shows the amount alone with no percent', () => {
    expect(changeText({ change: '+$1.25', percent: '', tone: 'up' })).toBe('+$1.25');
  });
});

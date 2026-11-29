import { formatChartTime, formatTime, isSameDay } from '../dates';

// 2026-11-26 14:31 UTC, a Thursday.
const TIMESTAMP = Date.UTC(2026, 10, 26, 14, 31);
const US = { locale: 'en-US', hour12: true } as const;
const ES = { locale: 'es-ES', hour12: false } as const;
const AR = { locale: 'ar-AE-u-nu-latn', hour12: true } as const;

describe('formatChartTime', () => {
  it.each([
    ['time', US, '2:31 PM'],
    ['weekdayTime', US, 'Thu 2:31 PM'],
    ['date', US, 'Nov 26'],
    ['monthYear', US, 'Nov 2026'],
    ['time', ES, '14:31'],
    ['date', ES, '26 nov'],
    ['monthYear', ES, 'nov 2026'],
    ['time', AR, '2:31 م'],
    ['weekdayTime', AR, 'الخميس 2:31 م'],
    ['date', AR, '26 نوفمبر'],
    ['monthYear', AR, 'نوفمبر 2026'],
  ] as const)('reads %s in %s', (granularity, options, expected) => {
    expect(formatChartTime(TIMESTAMP, granularity, { ...options, timeZone: 'UTC' })).toBe(expected);
  });
});

describe('time zones', () => {
  it('formats in the zone it is given, so times follow a change of zone', () => {
    expect(formatTime(TIMESTAMP, { ...US, timeZone: 'UTC' })).toBe('2:31 PM');
    expect(formatTime(TIMESTAMP, { ...US, timeZone: 'America/New_York' })).toBe('9:31 AM');
    expect(formatTime(TIMESTAMP, { ...ES, timeZone: 'Europe/Madrid' })).toBe('15:31');
  });

  it('decides "today" in that zone', () => {
    const lateEvening = Date.UTC(2026, 10, 26, 23, 30);
    const nextMorning = Date.UTC(2026, 10, 27, 1, 0);
    expect(isSameDay(lateEvening, nextMorning, { ...US, timeZone: 'UTC' })).toBe(false);
    expect(isSameDay(lateEvening, nextMorning, { ...US, timeZone: 'America/New_York' })).toBe(true);
  });
});

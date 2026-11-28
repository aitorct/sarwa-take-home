import type { FormattingLocale } from './locales';

type TimeOptions = {
  locale: FormattingLocale;
  /** The device's clock setting: true for 12-hour time. Omitted, the locale's default applies. */
  hour12?: boolean;
  /**
   * An IANA zone, such as "Europe/Madrid". The app passes the device's current zone, so times
   * follow a change of zone; omitted, Hermes uses the zone it resolved when the formatter was built.
   */
  timeZone?: string;
};

// Dates use the platform's own DateTimeFormat, with the same formatting locale as numbers.
const formatters = new Map<string, Intl.DateTimeFormat>();

function dateTimeFormat(
  { locale, hour12, timeZone }: TimeOptions,
  fields: Intl.DateTimeFormatOptions,
) {
  const key = `${locale}|${hour12 ?? ''}|${timeZone ?? ''}|${JSON.stringify(fields)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      ...fields,
      // The cycle is named rather than passed as `hour12`, which older Intl rules map to a
      // 1-to-24 or 0-to-11 clock by the locale's default, giving "24:05" after midnight.
      ...(hour12 === undefined ? {} : { hourCycle: hour12 ? 'h12' : 'h23' }),
      timeZone,
    });
    formatters.set(key, formatter);
  }
  return formatter;
}

/** A time of day, such as "2:31 PM" or "14:31", from a timestamp in milliseconds. */
export function formatTime(timestampMs: number, options: TimeOptions): string {
  return dateTimeFormat(options, { hour: 'numeric', minute: '2-digit' }).format(timestampMs);
}

/** A date and time, such as "Nov 26, 2:31 PM", for times that aren't today. */
export function formatDateTime(timestampMs: number, options: TimeOptions): string {
  return dateTimeFormat(options, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(timestampMs);
}

/** How precisely a chart's point reads its time: by range, from 1D's time to 5Y's month. */
export type ChartTimeGranularity = 'time' | 'weekdayTime' | 'date' | 'monthYear';

const CHART_TIME_FIELDS: Record<ChartTimeGranularity, Intl.DateTimeFormatOptions> = {
  time: { hour: 'numeric', minute: '2-digit' },
  weekdayTime: { weekday: 'short', hour: 'numeric', minute: '2-digit' },
  date: { month: 'short', day: 'numeric' },
  monthYear: { month: 'short', year: 'numeric' },
};

/** A chart point's time: "2:31 PM", "Tue 2:30 PM", "Nov 26" or "Nov 2025", by granularity. */
export function formatChartTime(
  timestampMs: number,
  granularity: ChartTimeGranularity,
  options: TimeOptions,
): string {
  return dateTimeFormat(options, CHART_TIME_FIELDS[granularity]).format(timestampMs);
}

/** Whether two timestamps fall on the same calendar day in the options' time zone. */
export function isSameDay(a: number, b: number, options: TimeOptions): boolean {
  // The day's fields don't depend on the clock setting, so one formatter serves both.
  const formatter = dateTimeFormat(
    { locale: 'en-US', timeZone: options.timeZone },
    { year: 'numeric', month: '2-digit', day: '2-digit' },
  );
  return formatter.format(a) === formatter.format(b);
}

import type { FormattingLocale } from './locales';

type TimeOptions = {
  locale: FormattingLocale;
  /** The device's clock setting: true for 12-hour time. Omitted, the locale's default applies. */
  hour12?: boolean;
  /** Defaults to the device's time zone. Tests pass one explicitly. */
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

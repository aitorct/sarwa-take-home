import type { FormattingLocale } from './locales';

/**
 * A price or amount as a machine decimal string, such as "189.23": an optional minus, digits and
 * an optional dot with digits, never localized. Record 0007 describes the format. FormatJS
 * formats these strings exactly, so a value never passes through a float on its way to the screen.
 */
export type DecimalString = string;

/** The direction a signed value shows: its color and arrow. */
export type Tone = 'up' | 'down' | 'neutral';

export type NumberPart = Intl.NumberFormatPart;

export type SignedText = { text: string; parts: NumberPart[]; tone: Tone };

type CurrencyOptions = {
  locale: FormattingLocale;
  /** The asset's number of decimals. */
  precision: number;
  /** ISO 4217 code. Prices stay in US dollars, whatever the language. */
  currency?: string;
};

// Building a NumberFormat is the expensive step, so each one is built once per locale and options.
const formatters = new Map<string, Intl.NumberFormat>();

function numberFormat(locale: FormattingLocale, options: Intl.NumberFormatOptions) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

// Intl takes decimal strings, but TypeScript types them as numeric literals.
function asDecimal(value: DecimalString): Intl.StringNumericLiteral {
  return value as Intl.StringNumericLiteral;
}

function currencyOptions({
  precision,
  currency = 'USD',
}: CurrencyOptions): Intl.NumberFormatOptions {
  return {
    style: 'currency',
    currency,
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  };
}

/**
 * The true minus sign, U+2212, which every negative number shows in place of the hyphen-minus Intl
 * writes. It's as wide as the plus sign in SF Pro and Roboto, so a value keeps its width when its
 * sign flips, and it's the typographically correct sign.
 */
export const MINUS = '\u2212';

/** Parts with each minus sign written as the true minus. */
function withTrueMinus(parts: NumberPart[]): NumberPart[] {
  return parts.map((part) => (part.type === 'minusSign' ? { ...part, value: MINUS } : part));
}

/** Formatted text with its minus sign, if any, written as the true minus. */
function format(formatter: Intl.NumberFormat, value: Intl.StringNumericLiteral | number): string {
  return formatter
    .formatToParts(value)
    .map((part) => (part.type === 'minusSign' ? MINUS : part.value))
    .join('');
}

/** The tone of a formatted signed value, from its sign. A value that rounds to zero is neutral. */
export function toneOf(parts: NumberPart[]): Tone {
  if (parts.some((part) => part.type === 'minusSign')) return 'down';
  if (parts.some((part) => part.type === 'plusSign')) return 'up';
  return 'neutral';
}

function signed(formatter: Intl.NumberFormat, value: DecimalString): SignedText {
  const parts = withTrueMinus(formatter.formatToParts(asDecimal(value)));
  return { text: parts.map((part) => part.value).join(''), parts, tone: toneOf(parts) };
}

/** A price at the asset's precision, such as "$189.23" or "189,23 US$". */
export function formatPrice(value: DecimalString, options: CurrencyOptions): string {
  return format(numberFormat(options.locale, currencyOptions(options)), asDecimal(value));
}

/** A price in parts, for the rolling digits. */
export function formatPriceParts(value: DecimalString, options: CurrencyOptions): NumberPart[] {
  return withTrueMinus(
    numberFormat(options.locale, currencyOptions(options)).formatToParts(asDecimal(value)),
  );
}

/** A change in money with its sign, such as "+$2.31", and its tone. */
export function formatChange(value: DecimalString, options: CurrencyOptions): SignedText {
  const formatter = numberFormat(options.locale, {
    ...currencyOptions(options),
    signDisplay: 'exceptZero',
  });
  return signed(formatter, value);
}

/**
 * A ratio as a signed percentage, such as "0.0125" as "+1.25%", and its tone. With `signed` off it
 * drops the sign, as spoken text does when a word says the direction, and keeps the tone.
 */
export function formatPercent(
  ratio: DecimalString,
  {
    locale,
    fractionDigits = 2,
    signed: withSign = true,
  }: { locale: FormattingLocale; fractionDigits?: number; signed?: boolean },
): SignedText {
  if (!withSign) {
    const { tone } = formatPercent(ratio, { locale, fractionDigits });
    const formatter = numberFormat(locale, {
      style: 'percent',
      signDisplay: 'never',
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
    return { ...signed(formatter, ratio), tone };
  }
  const formatter = numberFormat(locale, {
    style: 'percent',
    signDisplay: 'exceptZero',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  return signed(formatter, ratio);
}

/** A large amount of money in compact form, such as a market cap: "$2.95T" or "2,95 B US$". */
export function formatCompactCurrency(
  value: DecimalString,
  { locale, currency = 'USD' }: { locale: FormattingLocale; currency?: string },
): string {
  const formatter = numberFormat(locale, {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumSignificantDigits: 3,
  });
  return format(formatter, asDecimal(value));
}

/** A large count in compact form, such as a volume: "48.2M". */
export function formatCompactNumber(
  value: number | DecimalString,
  { locale }: { locale: FormattingLocale },
): string {
  const formatter = numberFormat(locale, { notation: 'compact', maximumSignificantDigits: 3 });
  return format(formatter, typeof value === 'number' ? value : asDecimal(value));
}

/** A plain number with a fixed number of decimals, such as an age in seconds: "2.5" or "2,5". */
export function formatNumber(
  value: number,
  { locale, fractionDigits }: { locale: FormattingLocale; fractionDigits: number },
): string {
  const formatter = numberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  return format(formatter, value);
}

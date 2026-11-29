import { leftToRight, withoutMarks } from './bidi';
import { isRightToLeft, type FormattingLocale } from './locales';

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

/**
 * Parts with each minus sign written as the true minus, without Intl's bidirectional marks, and
 * without the parts that held only a mark. English and Spanish have no marks, so only right-to-left
 * locales change; their direction comes from ./bidi.ts instead.
 */
function withTrueMinus(parts: NumberPart[]): NumberPart[] {
  const result: NumberPart[] = [];
  for (const part of parts) {
    const value = part.type === 'minusSign' ? MINUS : withoutMarks(part.value);
    if (value !== '') result.push(value === part.value ? part : { ...part, value });
  }
  return result;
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

/**
 * A signed value's text, parts and tone. In a right-to-left locale its text is a left-to-right
 * block, so its sign stays left of its digits; its parts carry no marks and no isolate.
 */
function signed(
  formatter: Intl.NumberFormat,
  value: DecimalString,
  locale: FormattingLocale,
): SignedText {
  const parts = withTrueMinus(formatter.formatToParts(asDecimal(value)));
  const text = leftToRight(parts.map((part) => part.value).join(''), locale);
  return { text, parts, tone: toneOf(parts) };
}

/**
 * A price at the asset's precision, such as "$189.23" or "189,23 US$". In a right-to-left locale
 * it's a left-to-right block: "1,234.50 US$" in ar-AE.
 */
export function formatPrice(value: DecimalString, options: CurrencyOptions): string {
  const text = format(numberFormat(options.locale, currencyOptions(options)), asDecimal(value));
  return leftToRight(text, options.locale);
}

/**
 * A price in parts, for the rolling digits, which lay them out in a left-to-right row of their
 * own, so the parts carry no marks and no isolate.
 */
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
  return signed(formatter, value, options.locale);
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
    return { ...signed(formatter, ratio, locale), tone };
  }
  const formatter = numberFormat(locale, {
    style: 'percent',
    signDisplay: 'exceptZero',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  return signed(formatter, ratio, locale);
}

// The parts that make up a number's figure, with its sign.
const FIGURE_PARTS = new Set<string>([
  'minusSign',
  'plusSign',
  'integer',
  'group',
  'decimal',
  'fraction',
]);

/**
 * A compact value in a right-to-left locale, such as "2.95 ترليون US$": its figure, with its sign,
 * and its currency become left-to-right blocks, while its Arabic unit keeps the locale's order, so it
 * reads from the right as figure, unit, currency. Unisolated, "US$" would show as "$US", and a minus
 * could land after the digits.
 */
function rightToLeftCompact(parts: NumberPart[], locale: FormattingLocale): string {
  let text = '';
  let figure = '';
  for (const part of withTrueMinus(parts)) {
    if (FIGURE_PARTS.has(part.type)) {
      figure += part.value;
      continue;
    }
    if (figure) text += leftToRight(figure, locale);
    figure = '';
    text += part.type === 'currency' ? leftToRight(part.value, locale) : part.value;
  }
  return figure ? text + leftToRight(figure, locale) : text;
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
  if (!isRightToLeft(locale)) return format(formatter, asDecimal(value));
  return rightToLeftCompact(formatter.formatToParts(asDecimal(value)), locale);
}

/** A large count in compact form, such as a volume: "48.2M", or "48.2 مليون" in ar-AE. */
export function formatCompactNumber(
  value: number | DecimalString,
  { locale }: { locale: FormattingLocale },
): string {
  const formatter = numberFormat(locale, { notation: 'compact', maximumSignificantDigits: 3 });
  const input = typeof value === 'number' ? value : asDecimal(value);
  if (!isRightToLeft(locale)) return format(formatter, input);
  return rightToLeftCompact(formatter.formatToParts(input), locale);
}

/**
 * A plain number with a fixed number of decimals, such as an age in seconds: "2.5" or "2,5". In a
 * right-to-left locale it's a left-to-right block, so a sign stays left of its digits.
 */
export function formatNumber(
  value: number,
  { locale, fractionDigits }: { locale: FormattingLocale; fractionDigits: number },
): string {
  const formatter = numberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  return leftToRight(format(formatter, value), locale);
}

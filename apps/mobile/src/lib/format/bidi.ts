// Fixed text directions for values inside right-to-left text, as record 0014 decides. A React
// Native Text orders its characters by the first strong one, and the marks Intl inserts don't
// hold on screen: in an Arabic line, "1,234.50 US$" with Intl's marks shows as "$US 1,234.50".
// So in a right-to-left locale, a price, change or percentage drops those marks and becomes a
// left-to-right block, and a line composed of values starts with a right-to-left mark. In a
// left-to-right locale, every helper returns its text unchanged.
import { isRightToLeft, type FormattingLocale } from './locales';

/** The left-to-right, right-to-left and Arabic letter marks Intl inserts around signs. */
const MARKS = /[\u200E\u200F\u061C]/g;

const LEFT_TO_RIGHT_ISOLATE = '\u2066';
const FIRST_STRONG_ISOLATE = '\u2068';
const POP_DIRECTIONAL_ISOLATE = '\u2069';
const RIGHT_TO_LEFT_MARK = '\u200F';

/** Text without Intl's bidirectional marks. */
export function withoutMarks(text: string): string {
  return text.replace(MARKS, '');
}

/** A value as a left-to-right block, such as a price: its sign stays left of its digits. */
export function leftToRight(text: string, locale: FormattingLocale): string {
  if (!isRightToLeft(locale)) return text;
  return `${LEFT_TO_RIGHT_ISOLATE}${withoutMarks(text)}${POP_DIRECTIONAL_ISOLATE}`;
}

/**
 * A line composed of symbols and values, such as "▲ +2.31 US$ (+1.25%)", set to read in the
 * locale's direction. With no letter of its own, each platform would otherwise pick a direction.
 */
export function inReadingOrder(text: string, locale: FormattingLocale): string {
  return isRightToLeft(locale) ? `${RIGHT_TO_LEFT_MARK}${text}` : text;
}

/**
 * Text from another script inside a line, such as a company's English name, kept in its own
 * direction, so "Apple Inc." keeps its period after "Inc" and a name keeps its parentheses.
 */
export function isolated(text: string, locale: FormattingLocale): string {
  if (!isRightToLeft(locale)) return text;
  return `${FIRST_STRONG_ISOLATE}${text}${POP_DIRECTIONAL_ISOLATE}`;
}

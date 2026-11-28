// Type tokens, converted once from docs/design/tokens.json. System faces throughout: SF Pro on
// iOS and Roboto on Android, so Dynamic Type and font scaling apply. Android uses the same sizes
// in sp, except the large title, which follows Material 3's Title Large, and segment labels,
// which follow the native control. Numbers always use tabular figures.
// Left out: `nav-title`, because both platforms draw the navigation title natively.
import { Platform, type TextStyle } from 'react-native';

export type TypeStyle = Pick<
  TextStyle,
  'fontSize' | 'lineHeight' | 'fontWeight' | 'letterSpacing' | 'fontVariant'
>;

const tabular: TextStyle['fontVariant'] = ['tabular-nums'];

export const typography = {
  /** iOS large title (Large Title); Android uses the top app bar's Title Large. */
  largeTitle: Platform.select<TypeStyle>({
    ios: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
    default: { fontSize: 22, lineHeight: 28, fontWeight: '400' },
  }),
  /** Section titles on the detail screen, such as About, above their card (Title 3). */
  sectionTitle: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
  /** Empty and error state titles (Title 3). */
  emptyTitle: { fontSize: 20, lineHeight: 25, fontWeight: '700' },
  /** The detail screen's identity line, "Apple Inc. · Technology" (Footnote); the name at 600. */
  identity: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  /** The detail screen's context label: the period, the scrubbed time or "Last updated". */
  contextLabel: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  /** About and other running text (Subheadline). */
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  /** The symbol in a row. */
  rowSymbol: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  /** Button labels. */
  button: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  /** Range selector labels; native controls keep their own type. */
  segment: Platform.select<TypeStyle>({
    ios: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
    default: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  }),
  /** A swipe action's label under its icon, up to two lines in the action's 88 points. */
  actionLabel: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  /** Status capsule and snackbar text. */
  capsule: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  /** The company name in a row (Caption 1). */
  rowName: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  /** List caption, footnote and tile labels (Caption 1). */
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  /** The detail price, with rolling digits. */
  priceDisplay: {
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '600',
    letterSpacing: -1,
    fontVariant: tabular,
  },
  /** Stat tile values. */
  tileValue: { fontSize: 17, lineHeight: 22, fontWeight: '600', fontVariant: tabular },
  /** The change on the detail screen. */
  changeDetail: { fontSize: 15, lineHeight: 20, fontWeight: '500', fontVariant: tabular },
  /** The price in a row. */
  priceRow: { fontSize: 15, lineHeight: 20, fontWeight: '600', fontVariant: tabular },
  /** The change in a row. */
  changeRow: { fontSize: 12, lineHeight: 16, fontWeight: '600', fontVariant: tabular },
  /** High and low labels and the scrub time on the chart. */
  chartLabel: { fontSize: 11, lineHeight: 14, fontWeight: '500', fontVariant: tabular },
} satisfies Record<string, TypeStyle>;

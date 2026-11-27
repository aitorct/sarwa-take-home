// The 24-hour change as rows show it: a signed percentage whose tone comes from the displayed,
// rounded value, so 0.00% is neutral, as record 0009 decides.
import { getDeviceSettings } from '@/core/i18n';
import { useDayChange } from '@/core/realtime';
import { formatPercent, type SignedText } from '@/lib/format';

const NEUTRAL: SignedText = { text: '', parts: [], tone: 'neutral' };

/**
 * The day's change as formatted text with its tone, or undefined before the first quote. Spoken
 * text passes `signed: false`, since its words say the direction. With no reference price to
 * compare with, the text is empty and the tone neutral.
 */
export function useDayPercent(
  id: string,
  { signed = true }: { signed?: boolean } = {},
): SignedText | undefined {
  const change = useDayChange(id);
  if (!change) return undefined;
  if (change.ratio === undefined) return NEUTRAL;
  return formatPercent(change.ratio, { locale: getDeviceSettings().formattingLocale, signed });
}

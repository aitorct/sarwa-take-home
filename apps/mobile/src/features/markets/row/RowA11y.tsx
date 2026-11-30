// The row's one accessible element, which also handles its press, as plan 006, Decision 2, places
// it. A tap opens the stock in the current tab's stack, and press-in prefetches its detail and 1D
// history. Screen readers get the name and symbol as the label, the live price and change in words
// as the value, and watching as an action, so the swipe is never the only way
// (docs/design/ux-foundations.md, section 2). The row's parts arrive as children, and the value is
// read by the Pressable's own component, so a tick re-renders that element alone: not its parts,
// and not the Link, its menu and its preview around it.
//
// Long-press opens the row's menu, as plan 008, Decision 6, describes: iOS's Link.Menu with one
// action, and on Android the screen's menu at this row. In the Watchlist, removing goes through
// the screen, so the row slides out once the menu has closed; elsewhere it toggles the store.
//
// A Biggest moves tile is the same stock, so it shares all of this as the `tile` variant (plan
// 009, Decision 2): its label leads with the tile's own, "Biggest rise", its spoken value is the
// change alone, since the tile shows no price or star, and its corners clip the highlight.
import { Link, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  View,
  type AccessibilityActionEvent,
  type HostInstance,
  type PressableProps,
  useWindowDimensions,
} from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { usePrefetch } from '@/core/api';
import { getDeviceSettings } from '@/core/i18n';
import { useQuoteSubscription, useLiveQuote } from '@/core/realtime';
import { useCapsuleProblemReader, useStale } from '@/core/status';
import {
  toggleWatched,
  useIsLeavingRow,
  useRowMenuToggle,
  useShowsWatched,
} from '@/features/watchlist';
import { formatPrice } from '@/lib/format';
import { feedback, useMotionPreference } from '@/ui/motion';

import { menuCloseMs } from '../menu/menuClose';
import { useIsMenuOpen, useRowMenu, type RowMenuEdge } from '../menu/RowMenuProvider';
import { previewSize, RowPreview, type PreviewLayout } from '../preview/RowPreview';
import { useRowFocus } from '../watchlist/focus';
import { useRemoval } from '../watchlist/removal';
import { useDayPercent } from './dayChange';

type Variant = 'row' | 'tile';

// On iOS the highlight waits as long as a tap takes, so a scroll that starts on a row never flashes
// it. Android's ripple handles the same case itself.
const IOS_PRESS_DELAY_MS = 100;

/**
 * The row's spoken value: the price and the change in words, each tone a whole template so word
 * order follows the language, then the watched and stale states when they apply. With no change
 * to report, the price stands alone.
 */
function useSpokenValue(id: string, precision: number, variant: Variant): string | undefined {
  const { t } = useTranslation('markets');
  const headline = useLiveQuote(id);
  const percent = useDayPercent(id, { signed: false });
  const watched = useShowsWatched(id);
  const stale = useStale(id);
  if (!headline || !percent) return undefined;
  if (variant === 'tile') {
    return (
      t(`moves.tile.value.${percent.tone}`, { percent: percent.text }) +
      (stale ? t('row.stale') : '')
    );
  }
  const price = formatPrice(headline.price, {
    locale: getDeviceSettings().formattingLocale,
    precision,
  });
  return [
    percent.text ? t(`row.value.${percent.tone}`, { price, percent: percent.text }) : price,
    watched ? t('row.watched') : '',
    stale ? t('row.stale') : '',
  ].join('');
}

/**
 * The row's Pressable, reading its spoken value itself, so a tick re-renders this element and not
 * the Link, its menu and its preview, which wrap it through `asChild`.
 */
function RowPressable({
  id,
  precision,
  variant,
  ...props
}: PressableProps & {
  id: string;
  precision: number;
  variant: Variant;
  ref?: Ref<HostInstance>;
}) {
  const value = useSpokenValue(id, precision, variant);
  return (
    <Pressable {...props} accessibilityValue={value === undefined ? undefined : { text: value }} />
  );
}

export function RowA11y({
  id,
  name,
  symbol,
  precision,
  variant = 'row',
  tileLabel,
  onPressChange,
  onOpenChange,
  menuEdge,
  logoUrl,
  children,
}: {
  id: string;
  name: string;
  symbol: string;
  precision: number;
  /** A list row, or a Biggest moves tile. */
  variant?: Variant;
  /** A tile's own label, such as "Biggest rise", spoken before the stock. */
  tileLabel?: string;
  /** Called as a press starts and ends, so a tile keeps its stock while pressed. */
  onPressChange?: (pressed: boolean) => void;
  /**
   * Called as this element's own menu or preview opens and closes: Android's menu anchored here, or
   * iOS's preview, which shows only while its context menu does. Stable, as a state setter is.
   */
  onOpenChange?: (open: boolean) => void;
  /** Where Android's menu hangs from: a row's end, a tile's start, or the fall tile's end. */
  menuEdge?: RowMenuEdge;
  /** The company's logo, for the iOS preview's header. */
  logoUrl: string | undefined;
  children: ReactNode;
}) {
  const { t } = useTranslation(['markets', 'watchlist']);
  const { theme } = useUnistyles();
  const prefetch = usePrefetch();
  // A leaving row keeps showing as watched and offers no actions until it has gone.
  // In the Watchlist, every row that shows is watched, or leaving and frozen as watched, so its
  // menu and its action always remove, through the screen.
  const removal = useRemoval();
  const watched = useShowsWatched(id) || removal !== null;
  const leaving = useIsLeavingRow();

  // iOS's preview reads its size once, as it opens, so its layout is decided at press-in: the full
  // layout when the week is cached or can still load, the header alone when nothing is cached and
  // the capsule already shows a problem, or the last request for the week failed.
  const capsuleProblem = useCapsuleProblemReader();
  const window = useWindowDimensions();
  const [previewLayout, setPreviewLayout] = useState<PreviewLayout>('full');
  const onPressIn = () => {
    onPressChange?.(true);
    // Offline, a prefetch fails quietly; the detail screen loads on its own.
    prefetch.detail(id).catch(() => undefined);
    prefetch.history(id, '1D').catch(() => undefined);
    if (Platform.OS !== 'ios') return;
    const { cached, failed } = prefetch.historyState(id, '1W');
    setPreviewLayout(cached || !(capsuleProblem() || failed) ? 'full' : 'header');
    prefetch.history(id, '1W').catch(() => undefined);
  };
  // iOS redraws a closing menu with the action's new props, so after its action the menu keeps the
  // label and icon it opened with until it has closed.
  const reduced = useMotionPreference();
  const [heldWatched, setHeldWatched] = useState<boolean | null>(null);
  const menuWatched = heldWatched ?? watched;
  const holdMenu = (shown: boolean) => {
    setHeldWatched(shown);
    setTimeout(() => setHeldWatched(null), menuCloseMs(reduced));
  };
  // Android opens the screen's menu at this row; iOS's Link.Menu handles its own long-press.
  const menu = useRowMenu();
  const toggleFromMenu = useRowMenuToggle(id, menuCloseMs(reduced));
  const pressable = useRef<HostInstance>(null);
  const onLongPress =
    Platform.OS === 'android' && menu
      ? () =>
          menu.open(
            id,
            pressable,
            menuEdge ?? (variant === 'tile' ? 'start' : 'end'),
            toggleFromMenu,
          )
      : undefined;
  // The row stays pressed while its menu is open, so the menu shows which stock it acts on; the
  // same stock's row or tile elsewhere on the screen doesn't.
  const menuOpen = useIsMenuOpen(id, pressable);
  useEffect(() => {
    if (Platform.OS === 'android') onOpenChange?.(menuOpen);
  }, [menuOpen, onOpenChange]);
  // The screen reader's own feedback confirms the action, so no haptic plays here; the
  // announcement says what changed, since VoiceOver doesn't read the value again after an action.
  const focus = useRowFocus();
  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName !== 'toggleWatch' || leaving) return;
    if (removal && watched) removal.remove(id, 'screenReader');
    else toggleWatched(id);
    const text = t(watched ? 'watchlist:announce.removed' : 'watchlist:announce.added');
    // Queued on iOS, so it's spoken in full before anything that follows, such as a focus move.
    if (Platform.OS === 'ios')
      AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
    else AccessibilityInfo.announceForAccessibility(text);
  };
  // The row's element, for the menu's anchor and, in the Watchlist, for moving focus to it.
  const setPressable = (node: HostInstance | null) => {
    pressable.current = node;
    focus?.register(id, node);
  };

  return (
    <Link href={{ pathname: '/asset/[id]', params: { id } }} asChild>
      <Link.Trigger>
        <RowPressable
          id={id}
          precision={precision}
          variant={variant}
          ref={setPressable}
          onPressIn={onPressIn}
          onPressOut={onPressChange ? () => onPressChange(false) : undefined}
          onLongPress={onLongPress}
          unstable_pressDelay={Platform.OS === 'ios' ? IOS_PRESS_DELAY_MS : undefined}
          android_ripple={{ color: `${theme.colors.textPrimary}1A`, foreground: true }}
          accessible
          // A button, as the plan's rows are. Link gives its child the link role, and React
          // Native's role prop wins over accessibilityRole, so the row sets role itself.
          role="button"
          accessibilityLabel={
            variant === 'tile'
              ? t('markets:moves.tile.label', { label: tileLabel, name, symbol })
              : t('markets:row.label', { name, symbol })
          }
          // A tile's corners clip Android's ripple.
          style={variant === 'tile' ? styles.tile : undefined}
          accessibilityActions={
            leaving
              ? []
              : [
                  {
                    name: 'toggleWatch',
                    label: t(watched ? 'watchlist:actions.remove' : 'watchlist:actions.add'),
                  },
                ]
          }
          onAccessibilityAction={onAccessibilityAction}
        >
          {/* Link's asChild merges the Pressable's style as an object, which drops a style
              function, so the pressed background sits on a view inside it. */}
          {({ pressed }) => (
            <View style={[styles.press(pressed, menuOpen), variant === 'tile' && styles.tile]}>
              {children}
            </View>
          )}
        </RowPressable>
      </Link.Trigger>
      {Platform.OS === 'ios' ? (
        <Link.Menu>
          <Link.MenuAction
            icon={menuWatched ? 'star.slash' : 'star'}
            onPress={() => {
              feedback[watched ? 'toggleOff' : 'toggleOn'].play();
              holdMenu(watched);
              if (removal && watched) removal.remove(id, 'menu');
              else toggleFromMenu();
            }}
          >
            {t(menuWatched ? 'watchlist:actions.remove' : 'watchlist:actions.add')}
          </Link.MenuAction>
        </Link.Menu>
      ) : null}
      {Platform.OS === 'ios' ? (
        <Link.Preview style={previewSize(window, previewLayout)}>
          <RowPreview asset={{ id, name, symbol, precision, logoUrl }} layout={previewLayout} />
          <PreviewShown id={id} onChange={onOpenChange} />
        </Link.Preview>
      ) : null}
    </Link>
  );
}

/**
 * Mounted inside iOS's Link.Preview, whose content mounts only while the preview shows, so it
 * reports the preview opening and closing.
 */
function PreviewShown({ id, onChange }: { id: string; onChange?: (open: boolean) => void }) {
  const focused = useIsFocused();
  useQuoteSubscription([id], focused);
  useEffect(() => {
    onChange?.(true);
    return () => onChange?.(false);
  }, [onChange]);
  return null;
}

const styles = StyleSheet.create((theme) => ({
  // Opaque, so the swipe's action shows only where the row has moved away. iOS highlights a
  // pressed row; Android draws its ripple over it instead.
  press: (pressed: boolean, menuOpen: boolean) => ({
    backgroundColor:
      (pressed && Platform.OS === 'ios') || menuOpen
        ? theme.colors.surfacePressed
        : theme.colors.surface,
  }),
  tile: { borderRadius: theme.radius.frameTile, overflow: 'hidden' },
}));

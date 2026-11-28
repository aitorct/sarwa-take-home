// The Watchlist's closing slots and the spacer after its card, as plan 008, Decision 3, describes.
// A few channels carry the slots that are closing; each slot's height and the spacer read the same
// channels on the UI thread, so in every frame the spacer grows by exactly what the slots have
// lost. The content's height never changes during a removal, so the scroll offset is never pulled
// in, and the rows above stay put. Once a slot has closed, the spacer keeps its height until it's
// no longer needed: at once when the list's end is out of view, or as the user scrolls up from it.
import { useMemo } from 'react';
import { makeMutable, useSharedValue, type SharedValue } from 'react-native-reanimated';

/** How many slots can close at once; a removal takes at least a swipe's length, so 4 is plenty. */
// useClosing creates one shared value per channel by hand, so this matches its count.
export const CHANNELS = 4;

/** What the list knows of its scroll view, from its scroll events. */
export type ScrollState = {
  offset: number;
  viewport: number;
  /** The inset the system keeps at the top, as the scroll event reports it. */
  insetTop: number;
  /**
   * The offset at rest at the list's start, recorded at the first drag, since the screen opens at
   * its top. iOS reports a zero inset under the large title, which it adds through the adjusted
   * inset instead, so the offset at rest is the only reliable measure of it.
   */
  top: number | null;
  /** The inset the system keeps at the bottom, such as under the iOS tab bar. */
  insetBottom: number;
  /** The content's height, spacer included. */
  content: number;
};

export type Closing = {
  /** Each channel's progress, eased, from 0 to 1. */
  progress: SharedValue<number>[];
  /** Each channel's slot height when it started closing; 0 when free. */
  height: SharedValue<number>[];
  /** Which channels are taken, one bit each. */
  busy: SharedValue<number>;
  /** Height closed slots have given up, still held by the spacer. */
  kept: SharedValue<number>;
  scroll: SharedValue<ScrollState>;
  /** The card's opacity, which only the last row's removal lowers. */
  card: SharedValue<number>;
};

/** A list's channels, spacer and card, outside React for tests. */
export function createClosing(): Closing {
  return {
    progress: Array.from({ length: CHANNELS }, () => makeMutable(0)),
    height: Array.from({ length: CHANNELS }, () => makeMutable(0)),
    busy: makeMutable(0),
    kept: makeMutable(0),
    scroll: makeMutable<ScrollState>({
      offset: 0,
      viewport: 0,
      insetTop: 0,
      top: null,
      insetBottom: 0,
      content: 0,
    }),
    card: makeMutable(1),
  };
}

/** The list's channels, spacer and card, as shared values, CHANNELS of each per channel. */
export function useClosing(): Closing {
  const p0 = useSharedValue(0);
  const p1 = useSharedValue(0);
  const p2 = useSharedValue(0);
  const p3 = useSharedValue(0);
  const h0 = useSharedValue(0);
  const h1 = useSharedValue(0);
  const h2 = useSharedValue(0);
  const h3 = useSharedValue(0);
  const busy = useSharedValue(0);
  const kept = useSharedValue(0);
  const scroll = useSharedValue<ScrollState>({
    offset: 0,
    viewport: 0,
    insetTop: 0,
    top: null,
    insetBottom: 0,
    content: 0,
  });
  const card = useSharedValue(1);
  return useMemo(
    () => ({
      progress: [p0, p1, p2, p3],
      height: [h0, h1, h2, h3],
      busy,
      kept,
      scroll,
      card,
    }),
    [p0, p1, p2, p3, h0, h1, h2, h3, busy, kept, scroll, card],
  );
}

/** Takes a free channel, or returns -1 when every channel is closing a slot. */
export function acquire(closing: Closing): number {
  'worklet';
  const busy = closing.busy.get();
  for (let channel = 0; channel < CHANNELS; channel++) {
    if ((busy & (1 << channel)) === 0) {
      closing.busy.set(busy | (1 << channel));
      return channel;
    }
  }
  return -1;
}

/** The spacer's height: what closed slots gave up, plus what the closing ones have lost so far. */
export function spacerHeight(
  kept: number,
  heights: readonly number[],
  progress: readonly number[],
) {
  'worklet';
  let lost = kept;
  for (let channel = 0; channel < heights.length; channel++) {
    lost += (heights[channel] ?? 0) * (progress[channel] ?? 0);
  }
  return lost;
}

/**
 * The spacer the scroll offset still needs: the part of the viewport that would hang past the
 * rows' end without it. All of it while the list is scrolled, so the offset and the rows above
 * stay put even when the rows left no longer fill the screen; it closes as the user scrolls up.
 * Zero at the list's top, where the offset can't be pulled in, and whenever its end is out of view.
 */
export function neededSpacer(scroll: ScrollState, spacer: number): number {
  'worklet';
  const rows = scroll.content - spacer;
  const past = scroll.offset + scroll.viewport - scroll.insetBottom - rows;
  const scrolled = scroll.offset - (scroll.top ?? -scroll.insetTop);
  return scrolled > 0 ? Math.max(0, past) : 0;
}

/**
 * The spacer's height now. A plain loop rather than callbacks: the React Compiler hoists a pure
 * inline callback out of a worklet into a JavaScript function the UI thread can't call.
 */
export function currentSpacer(closing: Closing): number {
  'worklet';
  const heights: number[] = [];
  const progress: number[] = [];
  for (let channel = 0; channel < CHANNELS; channel++) {
    heights.push(closing.height[channel]?.get() ?? 0);
    progress.push(closing.progress[channel]?.get() ?? 0);
  }
  return spacerHeight(closing.kept.get(), heights, progress);
}

/**
 * Lets the kept height go as far as the scroll offset allows. It only ever shrinks, so it never
 * pushes the content, and the content's height drops by the same amount.
 */
export function settle(closing: Closing): void {
  'worklet';
  const spacer = currentSpacer(closing);
  const kept = closing.kept.get();
  const keep = Math.min(kept, neededSpacer(closing.scroll.get(), spacer));
  if (keep === kept) return;
  closing.kept.set(keep);
  const scroll = closing.scroll.get();
  closing.scroll.set({ ...scroll, content: scroll.content - (kept - keep) });
}

/** Drops the kept height, as when the screen blurs or refreshes, with the list's end out of view. */
export function resetSpacer(closing: Closing): void {
  'worklet';
  const kept = closing.kept.get();
  if (kept === 0) return;
  closing.kept.set(0);
  const scroll = closing.scroll.get();
  closing.scroll.set({ ...scroll, content: scroll.content - kept });
}

/** Records the content's height, spacer included, when it changes outside a scroll. */
export function setContent(closing: Closing, content: number): void {
  'worklet';
  closing.scroll.set({ ...closing.scroll.get(), content });
}

/** A channel's slot has closed: its height moves into what the spacer keeps, and it's free again. */
export function finish(closing: Closing, channel: number): void {
  'worklet';
  const height = closing.height[channel];
  const progress = closing.progress[channel];
  if (!height || !progress) return;
  closing.kept.set(closing.kept.get() + height.get());
  height.set(0);
  progress.set(0);
  closing.busy.set(closing.busy.get() & ~(1 << channel));
  settle(closing);
}

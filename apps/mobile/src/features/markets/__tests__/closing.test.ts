import {
  acquire,
  CHANNELS,
  createClosing,
  currentSpacer,
  finish,
  neededSpacer,
  resetSpacer,
  setContent,
  settle,
  spacerHeight,
} from '../watchlist/closing';

describe('the Watchlist closing slots', () => {
  it('grows the spacer by what the closing slots have lost', () => {
    expect(spacerHeight(0, [64, 72], [0.5, 0.25])).toBe(50);
    expect(spacerHeight(10, [64], [1])).toBe(74);
    expect(spacerHeight(0, [], [])).toBe(0);
  });

  it('needs a spacer only for the part of the viewport past the rows’ end', () => {
    const scroll = {
      offset: 300,
      viewport: 800,
      insetTop: 0,
      top: null,
      insetBottom: 80,
      content: 1100,
    };
    // The rows end at 1100 with no spacer: the visible end, 300 + 800 - 80, is above it.
    expect(neededSpacer(scroll, 0)).toBe(0);
    // With 64 of the content being spacer, the rows end at 1036, 16 short of the visible end.
    expect(neededSpacer({ ...scroll, offset: 380 }, 64)).toBe(64);
    expect(neededSpacer({ ...scroll, offset: 340 }, 64)).toBe(24);
  });

  it('hands out one channel per closing slot until all are taken', () => {
    const closing = createClosing();
    const taken = Array.from({ length: CHANNELS }, () => acquire(closing));
    expect(taken).toEqual([0, 1, 2, 3]);
    expect(acquire(closing)).toBe(-1);
    finish(closing, 2);
    expect(acquire(closing)).toBe(2);
  });

  it('keeps the closed height while the list’s end is in view, and lets it go otherwise', () => {
    const closing = createClosing();
    // At the list's end: the visible end, 380 + 800 - 80, is the content's end.
    closing.scroll.set({
      offset: 380,
      viewport: 800,
      insetTop: 0,
      top: null,
      insetBottom: 80,
      content: 1100,
    });
    const channel = acquire(closing);
    closing.height[channel]!.set(64);
    closing.progress[channel]!.set(1);
    expect(currentSpacer(closing)).toBe(64);
    finish(closing, channel);
    expect(closing.kept.get()).toBe(64);
    expect(currentSpacer(closing)).toBe(64);

    // Scrolling up 40 points lets 40 of it go, and the content shrinks by the same amount.
    closing.scroll.set({
      offset: 340,
      viewport: 800,
      insetTop: 0,
      top: null,
      insetBottom: 80,
      content: 1100,
    });
    settle(closing);
    expect(closing.kept.get()).toBe(24);
    expect(closing.scroll.get().content).toBe(1060);

    // It never grows back, even when the user scrolls down again.
    closing.scroll.set({
      offset: 400,
      viewport: 800,
      insetTop: 0,
      top: null,
      insetBottom: 80,
      content: 1060,
    });
    settle(closing);
    expect(closing.kept.get()).toBe(24);
  });

  it('needs no spacer at the list’s top, whatever its length', () => {
    // A short list at its top, under a 100-point large title: the offset can't be pulled in.
    const top = {
      offset: -100,
      viewport: 800,
      insetTop: 100,
      top: null,
      insetBottom: 80,
      content: 200,
    };
    expect(neededSpacer(top, 64)).toBe(0);
  });

  it('holds a scrolled offset even when the rows left no longer fill the screen', () => {
    // Scrolled 30 points down a list whose 136 points of rows can't fill the 720-point view: the
    // whole overhang is needed, or the offset and the rows above would be pulled in.
    const scrolled = {
      offset: -70,
      viewport: 800,
      insetTop: 100,
      top: null,
      insetBottom: 80,
      content: 200,
    };
    expect(neededSpacer(scrolled, 64)).toBe(-70 + 800 - 80 - 136);
  });

  it('measures how far the list is scrolled from its offset at rest when iOS reports no inset', () => {
    // iOS adds the large title's inset through the adjusted inset, so the event reports 0; the
    // first drag recorded the offset at rest, -100.
    const scroll = {
      offset: -70,
      viewport: 800,
      insetTop: 0,
      top: -100,
      insetBottom: 0,
      content: 200,
    };
    expect(neededSpacer(scroll, 64)).toBe(-70 + 800 - 136);
    expect(neededSpacer({ ...scroll, offset: -100 }, 64)).toBe(0);
  });

  it('drops the kept height when reset, and records the content’s height', () => {
    const closing = createClosing();
    closing.scroll.set({
      offset: 380,
      viewport: 800,
      insetTop: 0,
      top: 0,
      insetBottom: 80,
      content: 1100,
    });
    const channel = acquire(closing);
    closing.height[channel]!.set(64);
    closing.progress[channel]!.set(1);
    finish(closing, channel);
    expect(closing.kept.get()).toBe(64);
    resetSpacer(closing);
    expect(closing.kept.get()).toBe(0);
    expect(closing.scroll.get().content).toBe(1036);
    setContent(closing, 1200);
    expect(closing.scroll.get().content).toBe(1200);
  });

  it('lets the whole closed height go when the list’s end is out of view', () => {
    const closing = createClosing();
    closing.scroll.set({
      offset: 0,
      viewport: 800,
      insetTop: 0,
      top: null,
      insetBottom: 80,
      content: 2000,
    });
    const channel = acquire(closing);
    closing.height[channel]!.set(64);
    closing.progress[channel]!.set(1);
    finish(closing, channel);
    expect(closing.kept.get()).toBe(0);
    expect(currentSpacer(closing)).toBe(0);
  });
});

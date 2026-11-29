// Native layout, including recycled-cell transforms, is authoritative. Read it at most once per
// batching window and publish only membership changes. A scroll never renders the entire card.
import { useHeaderHeight } from 'expo-router/react-navigation';
import {
  createContext,
  use,
  useCallback,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { Platform } from 'react-native';

import { useQuoteSubscription } from '@/core/realtime';
import type { AppBarHeights } from '@/ui/native';
import { useScreenBottomInset } from '@/ui/overlay';

type Bounds = { top: number; bottom: number };
type Measurable = { getBoundingClientRect(): Bounds };
const EMPTY: readonly string[] = [];
const TILE = '@tile/';

export class Viewport {
  private nodes = new Map<string, Measurable>();
  private candidates?: Set<string>;
  private listeners = new Set<() => void>();
  private timer?: ReturnType<typeof setTimeout>;
  private visible: readonly string[] = EMPTY;
  private enabled = false;
  private frozen = false;
  private header = 0;
  private footer = 0;
  private bar?: AppBarHeights;
  private offset = 0;
  private root?: Measurable;
  setRoot(node?: Measurable) {
    this.root = node;
    this.schedule();
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  snapshot = () => this.visible;

  configure(
    focused: boolean,
    frozen: boolean,
    header: number,
    footer: number,
    bar?: AppBarHeights,
  ) {
    this.enabled = focused;
    this.frozen = frozen;
    this.header = header;
    this.footer = footer;
    this.bar = bar;
    if (!focused) this.setVisible(EMPTY);
    this.schedule();
  }
  stop() {
    this.enabled = false;
    clearTimeout(this.timer);
    this.timer = undefined;
  }
  observe(key: string, node: Measurable) {
    this.nodes.set(key, node);
    this.schedule();
    return () => {
      if (this.nodes.get(key) === node) this.nodes.delete(key);
      this.schedule();
    };
  }
  setCandidates(ids: string[]) {
    this.candidates = new Set(ids);
    this.schedule();
  }
  scroll = (offset: number) => {
    this.offset = offset;
    this.schedule();
  };
  schedule = () => {
    if (!this.enabled || this.frozen || this.timer !== undefined) return;
    this.timer = setTimeout(() => {
      this.timer = undefined;
      if (this.enabled && !this.frozen) this.measure();
    }, 200);
  };
  private measure() {
    const rect = this.root?.getBoundingClientRect();
    if (!rect) return;
    const top =
      rect.top +
      (this.bar
        ? Math.max(this.bar.collapsed, this.bar.expanded - Math.max(0, this.offset))
        : this.header);
    const bottom = rect.bottom - this.footer;
    const visible: string[] = [];
    for (const [key, node] of this.nodes) {
      if (this.candidates && !key.startsWith(TILE) && !this.candidates.has(key)) continue;
      const bounds = node.getBoundingClientRect();
      if (Math.min(bottom, bounds.bottom) > Math.max(top, bounds.top)) visible.push(key);
    }
    this.setVisible(visible.sort());
  }
  private setVisible(next: readonly string[]) {
    if (next.length === this.visible.length && next.every((id, i) => id === this.visible[i]))
      return;
    this.visible = next;
    for (const fn of this.listeners) fn();
  }
}

export const ViewportContext = createContext<Viewport | undefined>(undefined);

export function useViewport(focused: boolean, bar?: AppBarHeights, frozen = false) {
  const [viewport] = useState(() => new Viewport());
  const header = useHeaderHeight();
  const footer = useScreenBottomInset();
  useLayoutEffect(() => {
    viewport.configure(focused, frozen, Platform.OS === 'ios' ? header : 0, footer, bar);
    return () => viewport.stop();
  }, [viewport, focused, frozen, header, footer, bar]);
  return viewport;
}

export function ViewportQuotes({ viewport, focused }: { viewport: Viewport; focused: boolean }) {
  const visible = useSyncExternalStore(viewport.subscribe, viewport.snapshot);
  useQuoteSubscription(
    visible.filter((key) => !key.startsWith(TILE)),
    focused,
  );
  return null;
}

export function useViewportRef(key: string) {
  const viewport = use(ViewportContext);
  return useCallback(
    (node: Measurable | null) => {
      if (node && viewport) return viewport.observe(key, node);
    },
    [viewport, key],
  );
}

const noop = () => () => {};
export function useTileVisibility(side: 'rise' | 'fall') {
  const viewport = use(ViewportContext);
  const key = TILE + side;
  const ref = useViewportRef(key);
  // Standalone gallery tiles live outside a market viewport, on the gallery's own fake socket.
  const visible = useSyncExternalStore(
    viewport?.subscribe ?? noop,
    () => viewport?.snapshot().includes(key) ?? true,
  );
  return { ref, visible, onLayout: viewport?.schedule };
}

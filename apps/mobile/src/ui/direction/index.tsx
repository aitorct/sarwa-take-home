// The layout direction for code that React Native doesn't mirror, such as transforms and gesture
// offsets. It defaults to the app's direction, and a provider overrides it for a subtree that sets
// `direction: 'rtl'` itself, as the gallery's right-to-left row does.
import { createContext, use, type ReactNode } from 'react';
import { I18nManager } from 'react-native';

export type LayoutDirection = 'ltr' | 'rtl';

const LayoutDirectionContext = createContext<LayoutDirection | undefined>(undefined);

export function LayoutDirectionProvider({
  direction,
  children,
}: {
  direction: LayoutDirection;
  children: ReactNode;
}) {
  return <LayoutDirectionContext value={direction}>{children}</LayoutDirectionContext>;
}

/** The direction of the surrounding layout: a provider's, or else the app's. */
export function useLayoutDirection(): LayoutDirection {
  return use(LayoutDirectionContext) ?? (I18nManager.isRTL ? 'rtl' : 'ltr');
}

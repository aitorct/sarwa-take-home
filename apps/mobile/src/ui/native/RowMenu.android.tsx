// Android: Material 3's dropdown menu through Expo UI, hanging from a 1-point box at the
// long-pressed row's end edge, so Compose places it under the row and aligns it to that edge, or
// above when there's no room below (plan 008, Decision 6). A Biggest moves tile's box sits at its
// start edge, where the menu fits and starts, under the tile (plan 009). Its icons are Material Symbols vector
// drawables, from Google's material-design-icons repository (Apache 2.0), and its colors are set
// explicitly, so dynamic color never replaces the brand: labels in `text-primary` and icons in
// `text-secondary`, as Material 3's list tokens pair them. "Open" points to the trailing edge, so
// right-to-left layouts take the mirrored arrow; Expo UI's drawable parser ignores autoMirrored.
import { Host } from '@expo/ui';
import { DropdownMenu, DropdownMenuItem, Icon, Text } from '@expo/ui/jetpack-compose';
import { StyleSheet as RNStyleSheet, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { RowMenuIcon, RowMenuProps } from './RowMenu.types';

const ICONS: Record<RowMenuIcon, number> = {
  star: require('./icons/star.xml'),
  starFilled: require('./icons/star-filled.xml'),
  open: require('./icons/north-east.xml'),
};
const OPEN_RTL: number = require('./icons/north-west.xml');

export function RowMenu({ anchor, direction, items, onDismiss }: RowMenuProps) {
  // Read on every render, the closed ones included: Unistyles follows only the theme values a
  // render reads, so a menu that rendered nothing through a theme change would open in the old one.
  const { theme, rt } = useUnistyles();
  const scheme = rt.themeName;
  const surface = theme.colors.surfaceElevated;
  const label = theme.colors.textPrimary;
  const icon = theme.colors.textSecondary;
  if (!anchor) return null;
  return (
    <View
      pointerEvents="box-none"
      style={[styles.anchor, { top: anchor.y, height: anchor.height, start: anchor.x }]}
    >
      <Host
        style={RNStyleSheet.absoluteFill}
        colorScheme={scheme}
        layoutDirection={direction === 'rtl' ? 'rightToLeft' : 'leftToRight'}
      >
        <DropdownMenu expanded onDismissRequest={onDismiss} color={surface}>
          <DropdownMenu.Trigger>
            <Text> </Text>
          </DropdownMenu.Trigger>
          <DropdownMenu.Items>
            {items.map((item) => (
              <DropdownMenuItem
                key={item.key}
                onClick={() => {
                  item.onPress();
                  onDismiss();
                }}
                elementColors={{
                  textColor: label,
                  leadingIconColor: icon,
                }}
              >
                <DropdownMenuItem.LeadingIcon>
                  <Icon
                    source={
                      item.icon === 'open' && direction === 'rtl' ? OPEN_RTL : ICONS[item.icon]
                    }
                    size={24}
                    tint={icon}
                  />
                </DropdownMenuItem.LeadingIcon>
                <DropdownMenuItem.Text>
                  <Text color={label}>{item.label}</Text>
                </DropdownMenuItem.Text>
              </DropdownMenuItem>
            ))}
          </DropdownMenu.Items>
        </DropdownMenu>
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', width: 1 },
});

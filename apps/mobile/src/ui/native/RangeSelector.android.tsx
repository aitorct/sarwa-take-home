// Android: Material 3's connected button group, from the local module in
// modules/connected-button-group, because Expo UI 58's ToggleButton takes no shapes. Material
// morphs each button's shape and color on press and on selection. Colors are explicit, so
// dynamic color never replaces the brand.
import { Host } from '@expo/ui';
import { requireNativeView } from 'expo';
import type { ColorValue, NativeSyntheticEvent } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { commitRange, type RangeSelectorProps } from './RangeSelector.types';

type ConnectedButtonGroupProps = {
  segments: readonly { key: string; label: string; spokenLabel: string }[];
  selectedKey: string;
  groupLabel: string;
  containerColor: ColorValue;
  contentColor: ColorValue;
  checkedContainerColor: ColorValue;
  checkedContentColor: ColorValue;
  onSegmentSelect: (event: NativeSyntheticEvent<{ key: string }>) => void;
};

const ConnectedButtonGroupView = requireNativeView<ConnectedButtonGroupProps>(
  'ConnectedButtonGroup',
  'ConnectedButtonGroupView',
);

export function RangeSelector<K extends string>(props: RangeSelectorProps<K>) {
  const { options, selected, onChange } = props;
  const { theme, rt } = useUnistyles();
  return (
    <Host matchContents={{ vertical: true }} colorScheme={rt.themeName}>
      <ConnectedButtonGroupView
        segments={options}
        selectedKey={selected}
        groupLabel={props.accessibilityLabel}
        containerColor={theme.colors.separator}
        contentColor={theme.colors.textPrimary}
        checkedContainerColor={theme.colors.accent}
        checkedContentColor={theme.colors.onAccent}
        onSegmentSelect={(event) => {
          // The event carries one of the keys passed in as segments.
          commitRange(event.nativeEvent.key as K, selected, onChange);
        }}
      />
    </Host>
  );
}

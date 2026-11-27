// iOS: SwiftUI's segmented picker, full width, with the system's own look and motion.
import { Host } from '@expo/ui';
import { Picker, Text } from '@expo/ui/swift-ui';
import { accessibilityLabel, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { useUnistyles } from 'react-native-unistyles';

import { commitRange, type RangeSelectorProps } from './RangeSelector.types';

export function RangeSelector<K extends string>(props: RangeSelectorProps<K>) {
  const { options, selected, onChange } = props;
  const { rt } = useUnistyles();
  return (
    <Host matchContents={{ vertical: true }} colorScheme={rt.themeName} ignoreSafeArea="all">
      <Picker<K>
        label={props.accessibilityLabel}
        selection={selected}
        onSelectionChange={(key) => commitRange(key, selected, onChange)}
        modifiers={[pickerStyle('segmented'), accessibilityLabel(props.accessibilityLabel)]}
      >
        {options.map((option) => (
          <Text
            key={option.key}
            modifiers={[tag(option.key), accessibilityLabel(option.spokenLabel)]}
          >
            {option.label}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}

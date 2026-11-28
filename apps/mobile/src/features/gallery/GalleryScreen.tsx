// The development-only component gallery: each shared component in all its states, with controls
// for the states that are hard to reach on the real screens. Each plan adds a section for its
// components. Themes and language come from the device.
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { LiveDataSection } from './sections/LiveDataSection';
import { RangeSelectorSection } from './sections/RangeSelectorSection';
import { RollingNumberSection } from './sections/RollingNumberSection';
import { StatesSection } from './sections/StatesSection';

export function GalleryScreen() {
  const { t } = useTranslation('gallery');
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen options={{ title: t('title') }} />
      <RollingNumberSection />
      <RangeSelectorSection />
      <LiveDataSection />
      <StatesSection />
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: theme.space[4], paddingBottom: theme.space[8], gap: theme.space[8] },
}));

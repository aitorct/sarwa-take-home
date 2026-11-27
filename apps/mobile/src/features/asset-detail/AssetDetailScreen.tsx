import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

// The screen's scroll view comes first, so the iOS large title collapses with it. Its feature
// plan fills it.
export function AssetDetailScreen() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.screen}
      contentContainerStyle={styles.content}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { flexGrow: 1 },
}));

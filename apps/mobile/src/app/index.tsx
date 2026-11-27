import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

export default function Index() {
  return <View style={styles.screen} />;
}

const styles = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
}));

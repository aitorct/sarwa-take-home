// About: a section title over the stock's description in a card. The
// description waits for the detail, so it shows a skeleton until then; if the detail fails while
// the list is cached, the card holds "Couldn't load the details" with Try again instead, and the
// title stays (plan 007, Decision 11). The description comes in the app's language, or in English
// when the server has no translation, and reads in its own language's direction (record 0015).
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { textDirectionOf, type LayoutDirection } from '@/core/i18n';
import { useStale } from '@/core/status';
import { Button } from '@/ui/native';
import { SkeletonBlock, SkeletonProvider } from '@/ui/skeleton';

export function About({
  description,
  language,
  failed,
  fetching,
  onRetry,
}: {
  description: string | undefined;
  /** The description's language, as the server says it sent it. */
  language: string | undefined;
  failed: boolean;
  fetching: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation(['asset-detail', 'common']);
  const stale = useStale();
  return (
    <View style={styles.section}>
      <Text style={styles.title} accessibilityRole="header">
        {t('about.title')}
      </Text>
      <View style={styles.card}>
        {description !== undefined ? (
          <Text
            style={styles.body(textDirectionOf(language ?? 'en'))}
            accessibilityLanguage={language}
          >
            {description}
          </Text>
        ) : failed ? (
          <View style={styles.error}>
            <Text style={styles.errorText}>{t('about.error')}</Text>
            <Button label={t('common:tryAgain')} onPress={onRetry} variant="bordered" />
          </View>
        ) : (
          <SkeletonProvider state={fetching && !stale ? 'running' : 'stopped'}>
            <View style={styles.lines} accessible accessibilityLabel={t('common:loading')}>
              <SkeletonBlock width="100%" height={14} radius={7} />
              <SkeletonBlock width="92%" height={14} radius={7} />
              <SkeletonBlock width="60%" height={14} radius={7} />
            </View>
          </SkeletonProvider>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: { paddingHorizontal: 16, gap: 8 },
  title: { ...theme.typography.sectionTitle, color: theme.colors.textPrimary },
  card: {
    padding: 16,
    borderRadius: theme.radius.card,
    borderCurve: 'continuous',
    backgroundColor: theme.colors.surface,
  },
  // A paragraph aligns by its language (record 0014): Arabic at the right, and an English
  // fallback inside the Arabic app at the left. iOS aligns a paragraph that sets no alignment by
  // the app's language, whatever its layout direction, so it takes the writing direction too.
  // The skeleton follows the layout, since the description is expected in the app's language.
  body: (direction: LayoutDirection) => ({
    ...theme.typography.body,
    color: theme.colors.textPrimary,
    direction,
    writingDirection: direction,
  }),
  lines: { gap: 8, paddingVertical: 4 },
  error: { gap: 12, alignItems: 'flex-start' },
  errorText: { ...theme.typography.body, color: theme.colors.textSecondary },
}));

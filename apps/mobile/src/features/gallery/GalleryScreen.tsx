// The development-only component gallery: each shared component in all its states, with controls
// for the states that are hard to reach on the real screens. Each plan adds a section for its
// components. Themes and language come from the device.
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { GalleryMarketProvider } from './galleryMarket';
import { BarTitleSection } from './sections/BarTitleSection';
import { CapsuleSection } from './sections/CapsuleSection';
import { DetailSection } from './sections/DetailSection';
import { LiveDataSection } from './sections/LiveDataSection';
import { LogoSection } from './sections/LogoSection';
import { MovesSection } from './sections/MovesSection';
import { PreviewSection } from './sections/PreviewSection';
import { PricesSection } from './sections/PricesSection';
import { RangeSelectorSection } from './sections/RangeSelectorSection';
import { RollingNumberSection } from './sections/RollingNumberSection';
import { SkeletonSection } from './sections/SkeletonSection';
import { SparklineSection } from './sections/SparklineSection';
import { StatesSection } from './sections/StatesSection';
import { StockRowSection } from './sections/StockRowSection';
import { SwipeSection } from './sections/SwipeSection';
import { WatchlistSection } from './sections/WatchlistSection';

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
      {/* These read the gallery's own market, so their prices and connection are set by hand. */}
      <GalleryMarketProvider>
        <PricesSection />
        <StockRowSection />
        <MovesSection />
        <SparklineSection />
        <SkeletonSection />
        <DetailSection />
        <WatchlistSection />
        <PreviewSection />
      </GalleryMarketProvider>
      {/* These read the app's market, for the real logos' addresses. */}
      <LogoSection />
      <BarTitleSection />
      <SwipeSection />
      <CapsuleSection />
      <StatesSection />
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: theme.space[4], paddingBottom: theme.space[8], gap: theme.space[8] },
}));

// The Biggest moves card on Stocks (plan 009, Decision 2): the largest displayed 24-hour rise and
// fall, in two tiles inside a tonal frame under a "Biggest moves · Past 24 hours" header. It
// answers the screen's own question with two stocks the user can open. The tiles sit on `surface`,
// so green and red sit on white or the list's surface, as in the list, and the light cobalt frame
// highlights the pair.
//
// It's the list's header. While the list loads it shows its real header and labels with blocks for
// the stocks, on the rows' shimmer, and fades into the stocks with the rows. It shows once the list
// has at least two stocks. The server ranks the whole market while a tile is visible. The tiles sit side by side, or stack at the
// largest text sizes, as the shared row layout decides.
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useRefreshAssetList, type ListedAsset } from '@/core/api';
import { useBiggestMoves } from '@/core/realtime';
import { useTileVisibility } from '../viewport';

import { ROW_TEXT_SCALE_CAP, type RowLayout } from '../row/layout';
import { MoveTile, TilePlaceholder } from './MoveTile';
import { FRAME_PADDING, TILE_GAP, type TileLayout, TILE_PADDING } from './tileLayout';

/** The frame, its header and its tiles. While loading, it's hidden from screen readers. */
function Frame({
  tiles,
  loading,
  children,
}: {
  tiles: TileLayout;
  loading: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation(['markets', 'common']);
  return (
    <View
      style={styles.frame}
      accessibilityElementsHidden={loading}
      importantForAccessibility={loading ? 'no-hide-descendants' : 'auto'}
    >
      <View
        style={styles.header}
        accessible={!loading}
        accessibilityRole="header"
        accessibilityLabel={t('markets:moves.heading')}
      >
        <Text style={styles.title} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
          {t('markets:moves.title')}
        </Text>
        <Text style={styles.period} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
          {t('common:period.1D')}
        </Text>
      </View>
      <View style={styles.tiles(tiles)}>{children}</View>
    </View>
  );
}

function Card({
  assets,
  layout,
}: {
  assets: readonly ListedAsset[];
  layout: RowLayout | undefined;
}) {
  const isFocused = useIsFocused();
  const riseTile = useTileVisibility('rise');
  const fallTile = useTileVisibility('fall');
  const active = isFocused && (riseTile.visible || fallTile.visible);
  const ranking = useBiggestMoves(active);
  const refresh = useRefreshAssetList();
  const requested = useRef(new Set<string>());
  useEffect(() => {
    if (!active || !ranking) return;
    const missing = [ranking.rise, ranking.fall].flatMap((leader) =>
      leader && !assets.some((asset) => asset.id === leader.id) && !requested.current.has(leader.id)
        ? [leader.id]
        : [],
    );
    if (missing.length) {
      missing.forEach((id) => requested.current.add(id));
      void refresh().catch(() => {});
    }
  }, [ranking, assets, active, refresh]);
  if (ranking === null) return null;
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  return (
    <Frame tiles={layout?.tiles ?? 'sparkline'} loading={!ranking}>
      {!ranking ? (
        <TilePlaceholder
          side="rise"
          layout={layout}
          observe={riseTile.ref}
          onLayout={riseTile.onLayout}
        />
      ) : (
        <MoveTile
          side="rise"
          leader={ranking.rise}
          assets={byId}
          layout={layout}
          focused={isFocused}
          visible={riseTile.visible}
          observe={riseTile.ref}
          onLayout={riseTile.onLayout}
        />
      )}
      {!ranking ? (
        <TilePlaceholder
          side="fall"
          layout={layout}
          observe={fallTile.ref}
          onLayout={fallTile.onLayout}
        />
      ) : (
        <MoveTile
          side="fall"
          leader={ranking.fall}
          assets={byId}
          layout={layout}
          focused={isFocused}
          visible={fallTile.visible}
          observe={fallTile.ref}
          onLayout={fallTile.onLayout}
        />
      )}
    </Frame>
  );
}

export function BiggestMoves({
  assets,
  layout,
}: {
  /** The listed stocks, or undefined while the list loads. */
  assets: readonly ListedAsset[] | undefined;
  /** The list's shared layout, once measured. */
  layout: RowLayout | undefined;
}) {
  if (assets === undefined) {
    return (
      <Frame tiles={layout?.tiles ?? 'sparkline'} loading>
        <TilePlaceholder side="rise" layout={layout} />
        <TilePlaceholder side="fall" layout={layout} />
      </Frame>
    );
  }
  if (assets.length < 2) return null;
  return <Card assets={assets} layout={layout} />;
}

const styles = StyleSheet.create((theme) => ({
  frame: {
    marginHorizontal: theme.space[4],
    marginBottom: theme.space[3],
    paddingHorizontal: FRAME_PADDING,
    paddingBottom: FRAME_PADDING,
    borderRadius: theme.radius.frame,
    borderCurve: 'continuous',
    backgroundColor: theme.colors.tonalFrame,
  },
  // The period drops to its own line, at the start, when the two don't fit.
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: theme.space[2],
    paddingTop: TILE_PADDING,
    paddingBottom: theme.space[2],
    paddingHorizontal: theme.space[2],
  },
  title: { ...theme.typography.cardTitle, color: theme.colors.onTonalFrame },
  period: { ...theme.typography.caption, color: theme.colors.textSecondary },
  tiles: (tiles: TileLayout) => ({
    flexDirection: tiles === 'stacked' ? 'column' : 'row',
    gap: TILE_GAP,
  }),
}));

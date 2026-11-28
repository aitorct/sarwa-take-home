// The iOS long-press preview in its states, at the size it shows at: a rising, a falling and a
// flat week, a week still loading, which a button lets arrive so its skeleton fades into the line,
// and the header alone, as when nothing is cached while offline. Stale marks follow the gallery
// market's connection, which the Gallery prices section can drop. A right-to-left preview keeps
// time running left to right.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { previewSize, RowPreview } from '@/features/markets';
import { LayoutDirectionProvider } from '@/ui/direction';

import { PREVIEW_SAMPLES, useGalleryMarket } from '../galleryMarket';
import { Controls, Note, Section, StateButton } from '../parts';

function Framed({
  id,
  layout = 'full',
}: {
  id: keyof typeof PREVIEW_SAMPLES;
  layout?: 'full' | 'header';
}) {
  const window = useWindowDimensions();
  const size = previewSize(window, layout);
  return (
    <View style={[styles.frame, size]}>
      <RowPreview asset={PREVIEW_SAMPLES[id].asset} layout={layout} />
    </View>
  );
}

export function PreviewSection() {
  const { t } = useTranslation('gallery');
  const gallery = useGalleryMarket();
  // A preview decides its skeleton when it opens, so loading again opens a new one, as a press does.
  const [opening, setOpening] = useState(0);
  const reload = () => {
    gallery.weekReloads();
    setOpening((count) => count + 1);
  };
  return (
    <Section title={t('preview.title')}>
      <Note>{t('preview.note')}</Note>
      <Framed id="up" />
      <Framed id="down" />
      <Framed id="neutral" />
      <Note>{t('preview.loading')}</Note>
      <Controls>
        <StateButton label={t('preview.reload')} onPress={reload} />
        <StateButton label={t('preview.arrive')} onPress={gallery.weekArrives} />
      </Controls>
      <Framed key={opening} id="loading" />
      <Note>{t('preview.header')}</Note>
      <Framed id="up" layout="header" />
      <Note>{t('preview.rtl')}</Note>
      <View style={styles.rtl}>
        <LayoutDirectionProvider direction="rtl">
          <Framed id="up" />
        </LayoutDirectionProvider>
      </View>
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  frame: {
    alignSelf: 'center',
    borderRadius: theme.radius.preview,
    borderCurve: 'continuous',
    overflow: 'hidden',
    marginBottom: theme.space[3],
  },
  rtl: { direction: 'rtl' },
}));

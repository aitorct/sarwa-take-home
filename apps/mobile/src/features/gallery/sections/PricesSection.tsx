// Controls for the gallery's own market, which the row, sparkline and skeleton sections read:
// a tick that moves the rows' prices, and the stream's drop and reconnect, which make prices stale
// and live again through the app's own path.
import { useTranslation } from 'react-i18next';

import { useStale } from '@/core/status';

import { useGalleryMarket } from '../galleryMarket';
import { Controls, Note, Readout, Section, StateButton } from '../parts';

export function PricesSection() {
  const { t } = useTranslation('gallery');
  const gallery = useGalleryMarket();
  const stale = useStale();
  return (
    <Section title={t('prices.title')}>
      <Note>{t('prices.note')}</Note>
      <Readout>
        {t('liveData.stale', { value: stale ? t('liveData.yes') : t('liveData.no') })}
      </Readout>
      <Controls>
        <StateButton label={t('prices.tick')} onPress={gallery.tick} />
        <StateButton label={t('prices.drop')} onPress={gallery.drop} />
        <StateButton label={t('prices.reconnect')} onPress={gallery.goLive} />
      </Controls>
    </Section>
  );
}

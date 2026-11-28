// The detail screen's bar title (plan 009, Decision 6). It lives in the native navigation bar, so
// the gallery opens a screen of its own whose bar takes the detail screen's title options.
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Controls, Note, Section, StateButton } from '../parts';

export function BarTitleSection() {
  const { t } = useTranslation('gallery');
  const router = useRouter();
  return (
    <Section title={t('barTitle.title')}>
      <Note>{t('barTitle.note')}</Note>
      <Controls>
        <StateButton label={t('barTitle.open')} onPress={() => router.push('/gallery-title')} />
      </Controls>
    </Section>
  );
}

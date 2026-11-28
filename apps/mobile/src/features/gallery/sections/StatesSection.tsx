// Screen states that are hard to reach on purpose. "Fail this screen" throws while rendering, so
// the route's error boundary shows the route error view; Try again renders the gallery again.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Controls, Section, StateButton } from '../parts';

/** Throws while rendering, as a broken component would. */
function Failing(): null {
  throw new Error('The gallery failed this screen on purpose');
}

export function StatesSection() {
  const { t } = useTranslation('gallery');
  const [failing, setFailing] = useState(false);
  return (
    <Section title={t('states.title')}>
      <Controls>
        <StateButton label={t('states.fail')} onPress={() => setFailing(true)} />
      </Controls>
      {failing ? <Failing /> : null}
    </Section>
  );
}

// The component gallery. It sits in a tab's stack because a route without a tab trigger would open
// the first tab instead, and the stack's layout protects it so it exists in development builds only.
import type { ErrorBoundaryProps } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { reportRenderError } from '@/core/logging';
import { RouteError } from '@/ui/state';

export { GalleryScreen as default } from '@/features/gallery';

/** A failure while rendering replaces this screen only, and is logged (plan 006, Decision 18). */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { t } = useTranslation('common');
  return (
    <RouteError
      error={error}
      retry={retry}
      title={t('routeError')}
      actionLabel={t('tryAgain')}
      onError={reportRenderError}
    />
  );
}

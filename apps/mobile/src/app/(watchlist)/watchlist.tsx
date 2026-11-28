import type { ErrorBoundaryProps } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { reportRenderError } from '@/core/logging';
import { RouteError } from '@/ui/state';

export { WatchlistScreen as default } from '@/features/watchlist';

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

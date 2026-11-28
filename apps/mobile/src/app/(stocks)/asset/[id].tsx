// The detail screen, in this tab's stack, so the tab bar stays visible.
import type { ErrorBoundaryProps } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { reportRenderError } from '@/core/logging';
import { RouteError } from '@/ui/state';

export { AssetDetailScreen as default } from '@/features/asset-detail';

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

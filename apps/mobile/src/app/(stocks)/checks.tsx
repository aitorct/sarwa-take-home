import { Redirect } from 'expo-router';

import { ChecksScreen } from '@/features/checks';

// Plan 003's checks, in development builds only. It sits in a tab's stack because a route
// without a tab trigger would open the first tab instead.
export default function Checks() {
  if (!__DEV__) return <Redirect href="/" />;
  return <ChecksScreen />;
}

import { Redirect } from 'expo-router';

import { GalleryScreen } from '@/features/gallery';

// The component gallery, in development builds only. It sits in a tab's stack because a route
// without a tab trigger would open the first tab instead.
export default function Gallery() {
  if (!__DEV__) return <Redirect href="/" />;
  return <GalleryScreen />;
}

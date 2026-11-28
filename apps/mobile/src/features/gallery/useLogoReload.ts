// Loads the gallery's logos again from the server, so their network load and fade can be watched.
// Each reload gives every logo's address a new query, which no cache holds: emptying the caches
// alone isn't enough, because on Android Glide keeps an image on screen as an active resource,
// which survives the clear, and a remounted logo comes straight back from memory. The server
// ignores the query, so `DELAY=logos` and `FAIL=logos` still apply.
import { useState } from 'react';

import { clearLogoCaches, resetFailedLogos } from '@/ui/logo';

export function useLogoReload() {
  const [generation, setGeneration] = useState(0);
  const reload = () => setGeneration((value) => value + 1);

  return {
    /** Changes with each reload, for keys that mount the logos again. */
    generation,
    /** The address to load: the logo's own until the first reload, then a new one each time. */
    address: (logoUrl: string | undefined) =>
      logoUrl === undefined || generation === 0
        ? logoUrl
        : `${logoUrl}${logoUrl.includes('?') ? '&' : '?'}gallery=${generation}`,
    /**
     * Empties expo-image's caches and forgets the failures, for the whole app, then loads the
     * gallery's logos again. A clear that fails still reloads them.
     */
    clearAll: () => {
      resetFailedLogos();
      void clearLogoCaches()
        .catch(() => undefined)
        .then(reload);
    },
    /** Loads the gallery's logos again from the server, to replay their fade. */
    replay: reload,
  };
}

// Prepares haptics and the splash screen's exit at startup. The entry file imports it before Expo
// Router.
import * as SplashScreen from 'expo-splash-screen';

import { prepareFeedback } from './feedback';
import { duration } from './tokens';

prepareFeedback();

// The splash screen cross-fades into the first frame on both platforms, over the skeleton-to-content
// fade's duration (motion.md 4.8). iOS hides it in one frame unless asked to fade; Android fades it
// by default, following the animator duration scale, so Remove animations makes it instant.
SplashScreen.setOptions({ fade: true, duration: duration.standard });

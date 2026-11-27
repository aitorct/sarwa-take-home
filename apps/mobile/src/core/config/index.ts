// The app's configuration, resolved once at startup.
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { resolveApiConfig, type ApiConfig } from './resolve';

/** Where the app reaches the mock server. */
export const apiConfig: ApiConfig = resolveApiConfig({
  platform: Platform.OS,
  hostUri: Constants.expoConfig?.hostUri,
  override: process.env.EXPO_PUBLIC_API_URL,
});

export {
  ANDROID_EMULATOR_HOST,
  DEFAULT_PORT,
  resolveApiConfig,
  type ApiConfig,
  type ResolveInput,
} from './resolve';

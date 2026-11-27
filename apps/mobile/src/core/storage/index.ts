import { createMMKV } from 'react-native-mmkv';

/**
 * The app's key-value storage. MMKV is synchronous, so saved client state, such as the watchlist,
 * is there on the first render. It holds non-sensitive data only. Under Jest it's in memory.
 */
export const storage = createMMKV({ id: 'markets' });

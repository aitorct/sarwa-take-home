import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

/**
 * The app's key-value storage. MMKV is synchronous, so saved client state, such as the watchlist,
 * is there on the first render. It holds non-sensitive data only. Under Jest it's in memory.
 */
export const storage = createMMKV({ id: 'markets' });

/**
 * MMKV as the storage of Zustand's `persist` middleware, the three functions record 0003
 * describes. Being synchronous, it lets a store hydrate as it's created.
 */
export const mmkvStateStorage: StateStorage = {
  getItem: (name) => storage.getString(name) ?? null,
  setItem: (name, value) => storage.set(name, value),
  removeItem: (name) => {
    storage.remove(name);
  },
};

import type { StateStorage } from 'zustand/middleware';

import { createWatchlistStore, readSavedIds, WATCHLIST_KEY, WATCHLIST_VERSION } from '../store';

/** An in-memory stand-in for MMKV, seeded with what a previous launch saved. */
function memoryStorage(saved?: string) {
  const values = new Map<string, string>();
  if (saved !== undefined) values.set(WATCHLIST_KEY, saved);
  const storage: StateStorage = {
    getItem: (name) => values.get(name) ?? null,
    setItem: (name, value) => {
      values.set(name, value);
    },
    removeItem: (name) => {
      values.delete(name);
    },
  };
  return { storage, values };
}

function saved(state: unknown, version?: number) {
  return JSON.stringify(version === undefined ? { state } : { state, version });
}

describe('the watchlist store', () => {
  it('adds the most recently starred stock first', () => {
    const store = createWatchlistStore(memoryStorage().storage);
    store.getState().add('MSFT');
    store.getState().add('AAPL');
    expect(store.getState().ids).toEqual(['AAPL', 'MSFT']);
  });

  it('keeps a stock once, where it was, when it is added again', () => {
    const store = createWatchlistStore(memoryStorage().storage);
    store.getState().add('MSFT');
    store.getState().add('AAPL');
    store.getState().add('MSFT');
    expect(store.getState().ids).toEqual(['AAPL', 'MSFT']);
  });

  it('toggles a stock in and out', () => {
    const store = createWatchlistStore(memoryStorage().storage);
    store.getState().toggle('NVDA');
    expect(store.getState().ids).toEqual(['NVDA']);
    store.getState().toggle('NVDA');
    expect(store.getState().ids).toEqual([]);
  });

  it('saves the ids with the current version on every change, and nothing else', () => {
    const { storage, values } = memoryStorage();
    const store = createWatchlistStore(storage);
    store.getState().add('BRK-B');
    expect(JSON.parse(values.get(WATCHLIST_KEY) ?? '{}')).toEqual({
      state: { ids: ['BRK-B'] },
      version: WATCHLIST_VERSION,
    });
  });

  it('loads what was saved as the store is created, before any render', () => {
    const { storage } = memoryStorage(saved({ ids: ['AAPL', 'MSFT'] }, WATCHLIST_VERSION));
    const store = createWatchlistStore(storage);
    expect(store.getState().ids).toEqual(['AAPL', 'MSFT']);
  });

  it('loads a watchlist saved by version 0', () => {
    const { storage } = memoryStorage(saved({ ids: ['TSLA', 'AAPL'] }, 0));
    expect(createWatchlistStore(storage).getState().ids).toEqual(['TSLA', 'AAPL']);
  });

  it('loads a watchlist saved without a version', () => {
    const { storage } = memoryStorage(saved({ ids: ['TSLA'] }));
    expect(createWatchlistStore(storage).getState().ids).toEqual(['TSLA']);
  });

  it('starts empty when the current version saved a shape it cannot read', () => {
    const { storage } = memoryStorage(saved({ ids: 'AAPL' }, WATCHLIST_VERSION));
    expect(createWatchlistStore(storage).getState().ids).toEqual([]);
  });

  it('starts empty when the saved value is not JSON, and saves over it on the next change', () => {
    const { storage, values } = memoryStorage('{not json');
    const store = createWatchlistStore(storage);
    expect(store.getState().ids).toEqual([]);
    store.getState().add('AAPL');
    expect(JSON.parse(values.get(WATCHLIST_KEY) ?? '{}').state).toEqual({ ids: ['AAPL'] });
  });
});

describe('readSavedIds', () => {
  it('keeps valid ids once each, in their order', () => {
    expect(readSavedIds({ ids: ['AAPL', 'aapl', 'BRK-B', 42, 'AAPL', '', 'BRK.B'] })).toEqual([
      'AAPL',
      'BRK-B',
    ]);
  });

  it('reads anything else as an empty watchlist', () => {
    expect(readSavedIds(undefined)).toEqual([]);
    expect(readSavedIds(null)).toEqual([]);
    expect(readSavedIds({ watched: ['AAPL'] })).toEqual([]);
  });
});

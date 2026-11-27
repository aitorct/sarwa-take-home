// Every query key the market uses, from one factory, so one asset's history or every query can be
// invalidated by prefix.
import type { Range } from '@markets/contracts';

export const assetKeys = {
  all: ['assets'] as const,
  list: () => ['assets', 'list'] as const,
  detail: (id: string) => ['assets', 'detail', id] as const,
  histories: (id: string) => ['assets', 'history', id] as const,
  history: (id: string, range: Range) => ['assets', 'history', id, range] as const,
};

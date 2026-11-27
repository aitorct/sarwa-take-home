import { Random, streamFor } from './engine/random.ts';

/**
 * How long each REST response waits: between half and one and a half times `baseMs`, drawn from
 * a seeded stream, so loading states show as they would on a phone network and tests repeat.
 */
export function createLatency(baseMs: number, seed: number): () => number {
  const random = new Random(streamFor(seed, 'latency'));
  return () => Math.round(baseMs * (0.5 + random.uniform()));
}

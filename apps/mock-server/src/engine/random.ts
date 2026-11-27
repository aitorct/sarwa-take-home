// Seeded randomness. Every stream's full state comes from mixing its key, so two streams with nearby
// keys, such as consecutive bars, draw unrelated values, and a stream can be rebuilt at any time.
import { uniformFloat64 } from 'pure-rand/distribution/uniformFloat64';
import { xoroshiro128plusFromState } from 'pure-rand/generator/xoroshiro128plus';
import type { RandomGenerator } from 'pure-rand/types/RandomGenerator';

/** The murmur3 finalizer: nearby 32-bit inputs give unrelated outputs. */
function mix32(value: number): number {
  let x = value | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return x | 0;
}

/** FNV-1a, so string keys such as asset ids mix like numbers. */
function hashString(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash | 0;
}

/** A generator for a key such as `(seed, 'AAPL', 'bar', 5985936)`, seeded splitmix-style. */
export function streamFor(seed: number, ...key: readonly (string | number)[]): RandomGenerator {
  let hash = mix32(seed ^ 0x2545f491);
  for (const part of key) {
    const value = typeof part === 'string' ? hashString(part) : part | 0;
    hash = mix32(hash ^ mix32(value + 0x632be5ab));
  }
  const state: number[] = [];
  for (let word = 0; word < 4; word++) {
    hash = (hash + 0x9e3779b9) | 0;
    state.push(mix32(hash));
  }
  // xoroshiro needs a state that isn't all zeros.
  if (!state.some((word) => word !== 0)) state[0] = 1;
  return xoroshiro128plusFromState(state);
}

/** Draws from one stream: uniform, normal and exponential values. */
export class Random {
  readonly #rng: RandomGenerator;
  #spare: number | undefined;

  constructor(rng: RandomGenerator) {
    this.#rng = rng;
  }

  /** In [0, 1). */
  uniform(): number {
    return uniformFloat64(this.#rng);
  }

  /** A standard normal draw, through the Box–Muller transform. */
  normal(): number {
    if (this.#spare !== undefined) {
      const spare = this.#spare;
      this.#spare = undefined;
      return spare;
    }
    // 1 − u lies in (0, 1], so the logarithm is finite.
    const radius = Math.sqrt(-2 * Math.log(1 - this.uniform()));
    const angle = 2 * Math.PI * this.uniform();
    this.#spare = radius * Math.sin(angle);
    return radius * Math.cos(angle);
  }

  /** An exponential draw with mean 1. */
  exponential(): number {
    return -Math.log(1 - this.uniform());
  }
}

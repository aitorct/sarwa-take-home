// Prices inside the engine are integers in the asset's minor units, so turning them into the wire's
// decimal strings never goes through a float, as record 0007 requires.

/** A walk value, in log space, rounded to the asset's minor units. Never below one unit. */
export function toMinor(logPrice: number, scale: number): number {
  return Math.max(1, Math.round(Math.exp(logPrice) * scale));
}

/** Minor units as a decimal string with exactly `precision` decimals. */
export function formatMinor(minor: number, precision: number): string {
  const digits = String(minor).padStart(precision + 1, '0');
  if (precision === 0) return digits;
  return `${digits.slice(0, -precision)}.${digits.slice(-precision)}`;
}

/** A price times a share count, in whole units, rounded half up, computed exactly. */
export function wholeAmount(minor: number, precision: number, shares: number): string {
  const scale = 10n ** BigInt(precision);
  const total = BigInt(minor) * BigInt(shares);
  return ((total + scale / 2n) / scale).toString();
}

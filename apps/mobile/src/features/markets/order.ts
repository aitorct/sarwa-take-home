// The order Stocks shows, as plan 006, Decision 9, decides: the server's market-cap order at
// launch and on pull to refresh, and the current order through every other refetch, so rows never
// move under the user's finger after a long absence.

/**
 * The ids in the order the list shows. With no current order, an empty one, or `adopt` set by a
 * pull to refresh, it takes the incoming order. Otherwise it keeps the current order, drops ids
 * the response no longer has, and appends new ones at the end in their incoming order.
 */
export function keepOrder(
  current: readonly string[] | undefined,
  incoming: readonly string[],
  adopt: boolean,
): string[] {
  if (adopt || !current || current.length === 0) return [...incoming];
  const present = new Set(incoming);
  const kept = current.filter((id) => present.has(id));
  const known = new Set(kept);
  return [...kept, ...incoming.filter((id) => !known.has(id))];
}

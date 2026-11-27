// The status capsule's height, which lists add to their bottom padding, as plan 002's hand-off
// places it in core. Plan 006's capsule writes its height as it starts entering and 0 once it
// has left, so the padding grows before it covers a row and shrinks after, as
// docs/design/motion.md, section 4.9, describes.
export class CapsuleInset {
  #height = 0;
  #listeners = new Set<() => void>();

  get(): number {
    return this.#height;
  }

  set(height: number): void {
    const next = Math.max(0, height);
    if (next === this.#height) return;
    this.#height = next;
    for (const listener of this.#listeners) listener();
  }

  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }
}

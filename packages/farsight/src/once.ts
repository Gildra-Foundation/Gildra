/**
 * Things worked out once per key in the background (a land grid, a colour grade): asked for by every frame,
 * there from some later one. `ready` is told when one arrives.
 */
export class Once<T> {
  private readonly known = new Map<string, { value: T | null; loading: boolean }>();
  private readonly ready: () => void;
  constructor(ready: () => void) { this.ready = ready; }

  /** The value; null while it loads or when it failed; undefined when nobody has asked for it yet (then `load`). */
  peek(key: string): T | null | undefined { return this.known.get(key)?.value; }
  loading(key: string) { return this.known.get(key)?.loading ?? false; }

  load(key: string, value: Promise<T | null>): null {
    const entry: { value: T | null; loading: boolean } = { value: null, loading: true };
    this.known.set(key, entry);
    value.then(
      (loaded) => { entry.value = loaded; entry.loading = false; if (loaded !== null) this.ready(); },
      () => { entry.loading = false; },
    );
    return null;
  }
}

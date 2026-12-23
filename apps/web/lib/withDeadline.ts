/**
 * A result many visitors wait for together must end. A fetch's own timeout is not enough: Next drops the signal
 * when it refreshes a stale entry and waits on its cache lock without one, and one read that never answered
 * after a server restart kept every talent and specialization page loading for hours (2026-12-23).
 * Wrap the shared promise, not each caller: when the time is up it fails, is forgotten, and the next visit tries again.
 */
export function withDeadline<T>(work: Promise<T>, milliseconds: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} did not answer in ${milliseconds} ms`)), milliseconds);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

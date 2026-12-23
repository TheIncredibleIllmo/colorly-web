const running = new Map<string, Promise<unknown>>();

/**
 * Runs `work` once for callers that ask at the same time with the same key, and gives them all its result.
 * The server handles many people at once, so the key must be something only one person has.
 */
export function singleFlight<T>(key: string, work: () => Promise<T>): Promise<T> {
  const current = running.get(key) as Promise<T> | undefined;
  if (current) return current;
  const started = work().finally(() => running.delete(key));
  running.set(key, started);
  return started;
}

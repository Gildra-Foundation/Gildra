type Kept = { body: string; at: number };

const kept = new Map<string, Kept>();
const MAX_ENTRIES = 100;
const MAX_LENGTH = 512 * 1024;
const MAX_AGE_MS = 6 * 3_600_000;

const refused = (error: unknown) => {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" && status >= 400 && status < 500 && status !== 408 && status !== 429;
};

/**
 * Reads a public JSON body and remembers it. While the API is slow or down the last answer stands in for up to six
 * hours: a page rendered in that minute keeps its numbers instead of losing the block. A refusal (404, 400) is an
 * answer of its own and passes through. Only for reads that are the same for every visitor.
 */
export async function lastGoodJson<T>(key: string, read: () => Promise<string>, now = Date.now): Promise<T> {
  try {
    const body = await read();
    const value = JSON.parse(body) as T;
    kept.delete(key);
    if (body.length <= MAX_LENGTH) kept.set(key, { body, at: now() });
    if (kept.size > MAX_ENTRIES) kept.delete(kept.keys().next().value!);
    return value;
  } catch (error) {
    const last = kept.get(key);
    if (!last || refused(error) || now() - last.at > MAX_AGE_MS) throw error;
    console.warn(`${key}: kept the last answer`, error instanceof Error ? error.message : error);
    return JSON.parse(last.body) as T;
  }
}

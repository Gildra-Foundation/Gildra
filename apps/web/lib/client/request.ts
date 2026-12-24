/**
 * The one way the browser asks the site for JSON. Every request has a deadline, a refusal is a
 * `RequestError` with a code to choose the words by, and a request its caller cancelled rejects with
 * something else (`isCancelled`), so a closed window never shows an error.
 *
 *   const run = await requestJson<Run>("/api/wow/runs", { body: { id } });   // POST with JSON
 *   const list = await requestJson<Row[]>(url, { signal });                  // GET
 *
 * A component that shows what it loads uses `useRequest` (./useRequest).
 */
export class RequestError extends Error {
  /** What the server called it (`code` or `error` of its answer), else `timeout`, `network`, `bad_answer` or `http_<status>`. */
  readonly code: string;
  /** HTTP status; 0 when no answer came. */
  readonly status: number;
  /** The server's own sentence, if it sent one. */
  readonly detail: string;
  /** The whole answer, for the few callers that read more of it. */
  readonly body: unknown;

  constructor(code: string, status = 0, detail = "", body?: unknown) {
    super(detail || code);
    this.name = "RequestError";
    this.code = code;
    this.status = status;
    this.detail = detail;
    this.body = body;
  }
}

/** True when the caller itself stopped the request: nothing to tell the reader. */
export const isCancelled = (reason: unknown) => reason instanceof Error && reason.name === "AbortError";

export type RequestOptions = Omit<RequestInit, "body" | "signal"> & {
  /** Sent as JSON; the method is POST unless named. */
  body?: unknown;
  signal?: AbortSignal;
  /** The deadline of the whole request, its body included. */
  timeoutMs?: number;
};

const text = (value: unknown) => typeof value === "string" ? value : "";

function refusal(status: number, body: unknown) {
  const { code, error, detail, message } = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  return new RequestError(text(code) || text(error) || `http_${status}`, status, text(detail) || text(message), body);
}

export async function requestJson<T>(url: string, { body, signal, timeoutMs = 20_000, headers, ...init }: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener("abort", cancel, { once: true });
  let late = false;
  const timer = setTimeout(() => { late = true; cancel(); }, timeoutMs);
  try {
    const response = await fetch(url, {
      ...init,
      ...(body === undefined ? { headers } : { method: init.method ?? "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }),
      signal: controller.signal,
    });
    const answer = await response.text();
    let value: unknown;
    try { value = answer ? JSON.parse(answer) : undefined; }
    catch { if (response.ok) throw new RequestError("bad_answer", response.status); }
    if (!response.ok) throw refusal(response.status, value);
    return value as T;
  } catch (reason) {
    if (reason instanceof RequestError || (signal?.aborted && !late)) throw reason;
    throw new RequestError(late ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

type Kept = { at: number; answer: Promise<unknown>; value?: unknown };
const kept = new Map<string, Kept>();
const KEPT_ANSWERS = 100;

/** A GET shared by everyone who asks for the same address within `ttlMs`. A failure is not kept. */
export function cachedJson<T>(url: string, ttlMs = 60_000): Promise<T> {
  const known = kept.get(url);
  if (known && Date.now() - known.at < ttlMs) return known.answer as Promise<T>;
  const entry: Kept = { at: Date.now(), answer: requestJson<T>(url) };
  entry.answer.then(
    (value) => { entry.value = value; },
    () => { if (kept.get(url) === entry) kept.delete(url); },
  );
  kept.delete(url);
  kept.set(url, entry);
  if (kept.size > KEPT_ANSWERS) kept.delete(kept.keys().next().value!);
  return entry.answer as Promise<T>;
}

/** The answer of `cachedJson` if it is already here, to show it without a loading state. */
export function cachedNow<T>(url: string, ttlMs = 60_000): T | undefined {
  const known = kept.get(url);
  return known && Date.now() - known.at < ttlMs ? known.value as T | undefined : undefined;
}

export const forgetCached = (url: string) => { kept.delete(url); };

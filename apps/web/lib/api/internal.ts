import "server-only";
import { apiInternalUrl } from "@/lib/env";
import { lastGoodJson } from "./lastGood";

type InternalRequest = Omit<RequestInit, "signal"> & { timeoutMs: number };

/** A request to the internal Gildra API (API_INTERNAL_URL) that gives up after `timeoutMs`. */
export function internalApiFetch(path: string, { timeoutMs, ...init }: InternalRequest) {
  return fetch(`${apiInternalUrl()}${path}`, { ...init, signal: AbortSignal.timeout(timeoutMs) });
}

/** The body of a successful response; otherwise "<label> request failed (<status>)". */
async function readApiText(response: Response, label: string) {
  if (!response.ok) throw Object.assign(new Error(`${label} request failed (${response.status})`), { status: response.status });
  return response.text();
}

export const readApiJson = async <T>(response: Response, label: string) => JSON.parse(await readApiText(response, label)) as T;

/**
 * A public read of the internal API: the last good answer stands in while the API does not answer.
 * `path` names the read, so it must hold everything the answer depends on.
 */
export const readPublicJson = <T>(path: string, label: string, request: () => Promise<Response>) =>
  lastGoodJson<T>(path, async () => readApiText(await request(), label));

/** One JSON read of the internal API. Reads with `next.revalidate` are public and fall back to their last answer. */
export async function internalApiJson<T>(path: string, { label, ...request }: InternalRequest & { label: string }): Promise<T> {
  const read = () => internalApiFetch(path, request);
  if (request.next?.revalidate) return readPublicJson<T>(path, label, read);
  return readApiJson<T>(await read(), label);
}

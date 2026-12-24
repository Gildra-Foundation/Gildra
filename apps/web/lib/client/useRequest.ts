"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cachedJson, forgetCached, isCancelled, requestJson, RequestError, type RequestOptions } from "./request";

type Answer<T> = { key: string; data?: T; error?: RequestError };

export type RequestState<T> = {
  data: T | undefined;
  error: RequestError | undefined;
  /** True until the answer to the current address is here. */
  loading: boolean;
  reload: () => void;
};

/**
 * Loads the JSON a component shows. A new address cancels the previous request, `null` loads nothing,
 * a late answer never replaces a newer one, and leaving the page cancels the request.
 *
 *   const { data, error, loading, reload } = useRequest<Page>(open ? `/api/…?q=${q}` : null);
 *
 * `cacheMs` shares the answer between components and visits of the page; `keepPrevious` shows the old
 * answer while the next one loads.
 */
export function useRequest<T>(url: string | null, options: Omit<RequestOptions, "signal"> & { cacheMs?: number; keepPrevious?: boolean } = {}): RequestState<T> {
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState<Answer<T>>({ key: "" });
  const latest = useRef(options);
  useEffect(() => { latest.current = options; });
  const key = url === null ? "" : `${turn} ${url} ${options.body === undefined ? "" : JSON.stringify(options.body)}`;

  useEffect(() => {
    if (!key || url === null) return;
    const { cacheMs, keepPrevious: _keep, ...init } = latest.current;
    const controller = new AbortController();
    (cacheMs ? cachedJson<T>(url, cacheMs) : requestJson<T>(url, { ...init, signal: controller.signal })).then(
      (data) => { if (!controller.signal.aborted) setAnswer({ key, data }); },
      (reason: unknown) => {
        if (controller.signal.aborted || isCancelled(reason)) return;
        setAnswer({ key, error: reason instanceof RequestError ? reason : new RequestError("network") });
      },
    );
    return () => controller.abort();
  }, [key, url]);

  const reload = useCallback(() => {
    if (url !== null) forgetCached(url);
    setTurn((value) => value + 1);
  }, [url]);
  const current = key !== "" && answer.key === key;
  return {
    data: current || (options.keepPrevious && key) ? answer.data : undefined,
    error: current ? answer.error : undefined,
    loading: key !== "" && !current,
    reload,
  };
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { requestJson } from "@/lib/client/request";
import { useRequest } from "@/lib/client/useRequest";
import type { ArtEra, ArtEraInfo, AtlasBundle } from "@/lib/wow/worldMap/bundle";
import { composeSet, mapSet, type MapSet } from "@/components/wow/worldMap/engine/sets";
import { artErasAt, artKey } from "../worldMapModel";

/** The atlas is a few hundred KB: on a slow phone it may take longer than the usual deadline. */
export const ATLAS_TIMEOUT = 120_000;
const NO_ART: ArtEraInfo[] = [];

/** The atlas' data: the maps of today at once, the maps of an era when the timeline reaches it (one small file each). */
export function useMapData(bundleUrl: string) {
  const { data: bundle, error } = useRequest<AtlasBundle>(bundleUrl, { timeoutMs: ATLAS_TIMEOUT });
  const [eraData, setEraData] = useState<Record<string, ArtEra>>({});
  const base = useMemo(() => (bundle ? mapSet("current", bundle.maps) : null), [bundle]);
  const sets = useRef(new Map<string, MapSet>());
  /** The maps of a moment once its eras have arrived (else null and the map keeps what it shows). */
  const setFor = useCallback((infos: ArtEraInfo[]) => {
    if (!base || !infos.length) return base;
    const key = artKey(infos), known = sets.current.get(key);
    if (known) return known;
    const eras = infos.map((info) => eraData[info.id]);
    if (eras.some((era) => !era)) return null;
    const made = composeSet(key, base, eras);
    sets.current.set(key, made);
    return made;
  }, [base, eraData]);
  const addEras = useCallback((eras: ArtEra[]) => setEraData((known) => ({ ...known, ...Object.fromEntries(eras.map((era) => [era.id, era])) })), []);
  return { bundle: bundle ?? null, failed: error !== undefined, art: bundle?.art ?? NO_ART, base, eraData, setFor, addEras };
}

/** The pictures at two moments of the timeline (now, and the left side of a comparison), and the files they need. */
export function useMoments({ art, eraData, addEras }: ReturnType<typeof useMapData>, bundleUrl: string, now: number, left: number | null) {
  const artNow = useMemo(() => artErasAt(art, now), [art, now]);
  const artLeft = useMemo(() => (left === null ? NO_ART : artErasAt(art, left)), [art, left]);
  // (As text: moving along one era asks for nothing new and stops nothing on its way.)
  const missing = [...new Set([...artNow, ...artLeft].map((info) => info.id))].filter((id) => !eraData[id]).join(" ");
  useEffect(() => {
    if (!missing) return;
    const controller = new AbortController(), { signal } = controller;
    const [path, query] = bundleUrl.split("?");
    Promise.all(missing.split(" ").map((id) => requestJson<ArtEra>(`${path}/${id}${query ? `?${query}` : ""}`, { signal, timeoutMs: ATLAS_TIMEOUT }).catch(() => null))).then((list) => {
      const loaded = list.filter((era) => era !== null);
      if (!signal.aborted && loaded.length) addEras(loaded);
    });
    return () => controller.abort();
  }, [missing, bundleUrl, addEras]);
  return { artNow, artLeft };
}

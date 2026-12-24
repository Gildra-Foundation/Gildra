"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { requestJson } from "@/lib/client/request";
import { loadSet, looksUrl, randomLooks } from "@/lib/wow/transmog/api";
import { transmogSlots, viewerSlot, type TransmogAppearance, type TransmogSlot } from "@/lib/wow/transmog/model";
import { lookIds, outfitArmor, pushHistory, toggleHidden, wearLook, wearSet, type Looks, type Snapshot } from "@/lib/wow/transmog/outfit";
import { STARTER_SET_ID, starterSet } from "@/lib/wow/transmog/starter";
import { defaultTransmogState, hasOwnLooks, parseTransmogState, serializeTransmogState, type TransmogState } from "@/lib/wow/transmog/state";
import { transmogCopy } from "./transmogCopy";

/** What the mannequin wears: restored from the share link, kept in the address, with undo and a look tried on. */
export function useTransmogOutfit(lang: "ru" | "en") {
  const failed = transmogCopy[lang].error;
  const [state, setState] = useState<TransmogState>(defaultTransmogState);
  const [looks, setLooks] = useState<Looks>(() => wearSet({}, starterSet[lang]));
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [wearingSet, setWearingSet] = useState<number | null>(STARTER_SET_ID);
  /** The visitor's own outfit; the starter one is left out of the link. */
  const [edited, setEdited] = useState(false);
  const [ready, setReady] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<{ slot: TransmogSlot; look: TransmogAppearance } | null>(null);
  const [busySlots, setBusySlots] = useState<TransmogSlot[]>([]);
  const pendingRef = useRef<TransmogSlot[]>([]);

  // Restore a share link (the starter outfit is already on the doll from the first HTML).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const parsed = parseTransmogState(params);
    const own = (restored: Looks) => { setLooks(restored); setWearingSet(null); setEdited(true); };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is read after hydration
    setState(parsed);
    const ids = transmogSlots.flatMap((slot) => parsed.looks[slot] || []);
    if (!ids.length) {
      // `s=` with no looks: the visitor shared an empty mannequin.
      if (hasOwnLooks(params)) own({});
      setReady(true);
      return;
    }
    const controller = new AbortController();
    requestJson<{ data: TransmogAppearance[] }>(looksUrl(lang, ids), { signal: controller.signal }).then(({ data }) => {
      const byId = new Map(data.map((entry) => [entry.modifiedAppearanceId, entry]));
      own(Object.fromEntries(transmogSlots.flatMap((slot) => {
        const look = byId.get(parsed.looks[slot] ?? 0);
        return look ? [[slot, look]] : [];
      })));
    }).catch(() => { if (!controller.signal.aborted) setNotice(failed); })
      .finally(() => { if (!controller.signal.aborted) setReady(true); });
    return () => controller.abort();
  }, [failed, lang]);

  // Keep the address bar a share link of the current outfit and frame.
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      const query = serializeTransmogState({ ...state, looks: edited ? lookIds(looks) : {} }, edited);
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [edited, looks, ready, state]);

  const patch = (next: Partial<TransmogState>) => setState((previous) => ({ ...previous, ...next }));
  /** One step of undo. `slots` show that their models are loading. */
  const change = ({ wear, set = null, slots, hidden }: { wear?: (previous: Looks) => Looks; set?: number | null; slots?: TransmogSlot[]; hidden?: TransmogSlot[] }) => {
    setHistory((previous) => pushHistory(previous, { looks, hidden: state.hidden }));
    setEdited(true);
    if (wear) { setLooks(wear); setWearingSet(set); }
    if (slots) pendingRef.current = slots;
    if (hidden) patch({ hidden });
  };

  const items = useMemo(() => {
    const map = new Map<number, number>();
    for (const slot of transmogSlots) {
      const tried = preview?.slot === slot ? preview.look : undefined, look = tried ?? looks[slot];
      if (look && (tried || !state.hidden.includes(slot))) map.set(viewerSlot(slot, look), look.displayId);
    }
    return map;
  }, [looks, preview, state.hidden]);

  /** The stage says when the models of the last change start loading and when they are in. */
  const onBusy = useCallback((busy: boolean) => {
    setBusySlots(busy ? pendingRef.current : []);
    if (busy) pendingRef.current = [];
  }, []);

  return {
    state, patch, looks, wearingSet, edited, ready, rolling, notice, setNotice, preview, busySlots,
    canUndo: history.length > 0,
    /** Viewer slot → display id of everything visible on the mannequin. */
    items,
    onBusy,
    /** Shows a look without wearing it; null takes it off. */
    tryOn: (slot: TransmogSlot, look: TransmogAppearance | null) => {
      if (look) pendingRef.current = [slot];
      setPreview(look && { slot, look });
    },
    pick: (slot: TransmogSlot, look: TransmogAppearance | undefined) => {
      setPreview(null);
      change({ wear: (previous) => wearLook(previous, slot, look), slots: look && [slot] });
    },
    hide: (slot: TransmogSlot) => change({ hidden: toggleHidden(state.hidden, slot) }),
    reset: () => change({ wear: () => ({}), hidden: [] }),
    undo: () => {
      const last = history.at(-1);
      if (!last) return;
      setHistory(history.slice(0, -1));
      setLooks(last.looks);
      setEdited(true);
      patch({ hidden: last.hidden });
    },
    wear: async (id: number) => {
      try {
        const detail = await loadSet(lang, id);
        change({ wear: (previous) => wearSet(previous, detail), set: detail.id, slots: detail.items.map((item) => item.slot) });
      } catch { setNotice(failed); }
    },
    /** One random look per armor slot, in the armor of the class (or of the outfit). */
    randomize: async () => {
      if (rolling) return;
      setRolling(true);
      try {
        const chosen = await randomLooks(lang, outfitArmor(state.cls, looks)), slots = Object.keys(chosen) as TransmogSlot[];
        if (!slots.length) throw new Error("nothing to wear");
        change({ wear: (previous) => ({ ...previous, ...chosen }), slots });
        setNotice("");
      } catch { setNotice(failed); }
      finally { setRolling(false); }
    },
  };
}
export type TransmogOutfit = ReturnType<typeof useTransmogOutfit>;

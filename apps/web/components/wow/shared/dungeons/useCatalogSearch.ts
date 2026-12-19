"use client";

import { useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";

// Keep the field responsive while a run of edits is replacing the same list.
// Isolated edits need only yield a paint. During a burst, skip intermediate
// grids and commit the latest term once the user pauses.
export function useCatalogSearch(commit: (value: string) => void, externalValue = "") {
  const [draft, setDraft] = useState({ source: externalValue, text: externalValue });
  // Reset/back navigation supersedes a pending edit. Accept our own URL
  // update without resetting the interval between consecutive keystrokes.
  if (draft.source !== externalValue) setDraft({ source: externalValue, text: externalValue });
  const lastEdit = useRef(-Infinity);
  const pending = useRef<{ cancel: () => void; flush: () => void } | null>(null);

  useLayoutEffect(() => () => pending.current?.cancel(), [externalValue]);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    const rapid = event.timeStamp - lastEdit.current < 240;
    lastEdit.current = event.timeStamp;
    setDraft({ source: externalValue, text: value });
    pending.current?.cancel();

    let timer: number | undefined;
    let frame: number | undefined;
    const cancel = () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      pending.current = null;
    };
    const flush = () => {
      cancel();
      commit(value);
    };
    pending.current = { cancel, flush };
    if (rapid && value) timer = window.setTimeout(flush, 150);
    else frame = requestAnimationFrame(() => { timer = window.setTimeout(flush, 0); });
  };
  const onBlur = () => pending.current?.flush();
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) pending.current?.flush();
  };
  return { value: draft.text, onChange, onBlur, onKeyDown };
}

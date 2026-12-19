"use client";

import { useLayoutEffect, useRef, type ChangeEvent, type KeyboardEvent } from "react";

// Let the native field handle typing and selection without rendering the
// catalogue or its controls. An external reset or Back still wins over a draft.
export function useCatalogSearch(commit: (value: string) => void, externalValue = "") {
  const ref = useRef<HTMLInputElement>(null);
  const lastEdit = useRef(-Infinity);
  const down = useRef<string | null>(null);
  const pending = useRef<{ cancel: () => void; flush: () => void; release: () => void } | null>(null);

  useLayoutEffect(() => {
    const input = ref.current;
    if (input && input.value !== externalValue) input.value = externalValue;
    return () => pending.current?.cancel();
  }, [externalValue]);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    const rapid = event.timeStamp - lastEdit.current < 240;
    lastEdit.current = event.timeStamp;
    pending.current?.cancel();

    let timer: number | undefined;
    const cancel = () => {
      window.clearTimeout(timer);
      pending.current = null;
    };
    const flush = () => {
      cancel();
      commit(value);
    };
    // Allow a follow-up keystroke before building the first set of results
    // or re-opening cards during deletion. Clearing always takes priority.
    const editing = (event.nativeEvent as InputEvent).inputType;
    const starting = value.length === 1 && editing === "insertText";
    const deleting = editing === "deleteContentBackward" && value.length > 1;
    const release = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, value && (rapid || starting || deleting) ? 100 : 0);
    };
    pending.current = { cancel, flush, release };
    // A held key can repeat. Bound the wait if the browser omits keyup.
    if (down.current && value) timer = window.setTimeout(flush, 400);
    else release();
  };
  const onBlur = () => {
    down.current = null;
    pending.current?.flush();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) pending.current?.flush();
    else if (!event.nativeEvent.isComposing && (event.key.length === 1 || event.key === "Backspace" || event.key === "Delete")) {
      down.current = event.key;
    }
  };
  const onKeyUp = (event: KeyboardEvent<HTMLInputElement>) => {
    if (down.current !== event.key) return;
    // Time spent holding the previous key is not a pause between edits.
    if (pending.current) lastEdit.current = event.timeStamp;
    down.current = null;
    pending.current?.release();
  };
  return { ref, defaultValue: externalValue, onChange, onBlur, onKeyDown, onKeyUp };
}

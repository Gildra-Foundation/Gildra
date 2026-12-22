"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, Keyboard, X } from "lucide-react";
import {
  bindingFromKeyboardEvent, bindingFromMouseEvent, bindingFromWheelEvent,
  isRiskyActionBinding,
} from "./actionBarBindings";
import styles from "./rotationBar.module.css";
import { actionBarBindingEditorCopy } from "./actionBarBindingEditorCopy";

/** Input is captured only in this explicitly focused recorder, never across the page. */
export function ActionBarBindingEditor({ position, label, bindings, labelAt, ru, onApply, onClose }: {
  position: number;
  label: string;
  bindings: readonly string[];
  labelAt: (position: number) => string;
  ru: boolean;
  onApply: (key: string) => void;
  onClose: () => void;
}) {
  const id = useId();
  const copy = actionBarBindingEditorCopy[ru ? "ru" : "en"];
  const captureRef = useRef<HTMLDivElement>(null);
  const applyRef = useRef<HTMLButtonElement>(null);
  const [recording, setRecording] = useState(true);
  const [candidate, setCandidate] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const conflict = candidate ? bindings.findIndex((key, index) => index !== position && key === candidate) : -1;
  const record = useCallback((key: string | null) => {
    if (!key) return;
    setCandidate(key);
    setRecording(false);
    setNotice("");
  }, []);

  useEffect(() => {
    if (recording) captureRef.current?.focus({ preventScroll: true });
    else applyRef.current?.focus({ preventScroll: true });
  }, [recording]);

  useEffect(() => {
    const node = captureRef.current;
    if (!node || !recording) return;
    const wheel = (event: WheelEvent) => {
      if (document.activeElement !== node) return;
      const key = bindingFromWheelEvent(event);
      if (!key) return;
      event.preventDefault();
      event.stopPropagation();
      record(key);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [record, recording]);

  return <section className={styles.editor} data-binding-editor aria-labelledby={`${id}-title`} onKeyDown={(event) => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
  }}>
    <header>
      <strong id={`${id}-title`}>{ru ? `Ячейка ${position + 1}: ` : `Slot ${position + 1}: `}{label}</strong>
      <button type="button" onClick={onClose} aria-label={copy.cancelKeyBinding}><X size={18} /></button>
    </header>
    <div>
      <div ref={captureRef} role="group" tabIndex={0} className={styles.capture} data-recording={recording || undefined}
        aria-label={copy.keyRecorder}
        onKeyDown={(event) => {
          if (!recording || event.key === "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          if (event.repeat || event.nativeEvent.isComposing) return;
          const key = bindingFromKeyboardEvent(event.nativeEvent);
          if (key) record(key);
          else if (!/^(Shift|Control|Alt|Meta|AltGraph)$/.test(event.key)) setNotice(copy.theBrowserDidNot);
        }}
        onMouseDown={(event) => {
          if (!recording) return;
          captureRef.current?.focus({ preventScroll: true });
          const key = bindingFromMouseEvent(event.nativeEvent);
          if (key) { event.preventDefault(); event.stopPropagation(); record(key); }
        }}
        onMouseUp={(event) => { if (event.button !== 0) event.preventDefault(); }}
        onAuxClick={(event) => { event.preventDefault(); event.stopPropagation(); }}
        onContextMenu={(event) => event.preventDefault()}>
        <Keyboard size={22} aria-hidden="true" />
        <span>{recording ? copy.pressAKeyOr : copy.newBinding}<kbd>{recording ? "…" : candidate?.split("+").map((part, index) => <span key={part}>{index > 0 ? "+" : ""}{part}</span>)}</kbd></span>
      </div>
      <div>
        {!recording && <button type="button" onClick={() => { setRecording(true); setNotice(""); }}>{copy.recordAgain}</button>}
        <button ref={applyRef} type="button" disabled={!candidate || recording} onClick={() => candidate && onApply(candidate)}><Check size={15} />{conflict >= 0 ? copy.reassign : copy.assign}</button>
        <button type="button" disabled={!bindings[position]} onClick={() => onApply("")}>{copy.clearBinding}</button>
      </div>
    </div>
    <div role="status" aria-live="polite">
      {conflict >= 0 ? <p>{ru ? `Уже назначено: ${labelAt(conflict)} (ячейка ${conflict + 1}). При назначении клавиша перейдёт сюда.` : `Already assigned: ${labelAt(conflict)} (slot ${conflict + 1}). Assigning moves it here.`}</p> : notice ? <p>{notice}</p> : null}
      {candidate && isRiskyActionBinding(candidate) && <p>{copy.yourBrowserOrOperating}</p>}
    </div>
  </section>;
}

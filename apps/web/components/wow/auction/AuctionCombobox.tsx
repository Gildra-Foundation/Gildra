"use client";
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import clsx from "clsx";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import styles from "./auction.module.css";

export type ComboOption = { key: string; label: string; render?: ReactNode };

/**
 * A text field with a list of suggestions (ARIA 1.2 combobox): arrows move through the list, Enter picks,
 * Escape closes. With `onSubmitText`, Enter without a highlighted option submits the typed text.
 */
export function AuctionCombobox({ id, label, value, onText, options, onPick, clearLabel, onDiscard, onSubmitText, error, placeholder, empty, icon, busy, disabled, className }: {
  id: string; label: string; value: string; onText: (text: string) => void; options: readonly ComboOption[];
  onPick: (option: ComboOption) => void; clearLabel?: string; onDiscard?: () => void; onSubmitText?: (text: string) => void; error?: string; placeholder?: string; empty?: string;
  icon?: ReactNode; busy?: boolean; disabled?: boolean; className?: string;
}) {
  const listId = useId(), [open, setOpen] = useState(false), [active, setActive] = useState(-1);
  const shown = !error && open && (options.length > 0 || Boolean(empty && value.trim().length >= 2 && !busy));
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const menu = list.current;
    const row = menu?.children[active];
    if (!shown || !menu || !row) return;
    // Scroll only the popup, leaving the input and the page in place.
    const box = menu.getBoundingClientRect(), item = row.getBoundingClientRect();
    const top = box.top + menu.clientTop, bottom = top + menu.clientHeight;
    if (item.top < top) menu.scrollTop += item.top - top;
    else if (item.bottom > bottom) menu.scrollTop += item.bottom - bottom;
  }, [active, shown, options]);
  const pick = (option: ComboOption) => { onPick(option); setOpen(false); setActive(-1); };
  const dismiss = () => { setOpen(false); setActive(-1); onDiscard?.(); };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); setOpen(true);
      if (!options.length) return;
      setActive(current => event.key === "ArrowDown" ? (current + 1) % options.length : current <= 0 ? options.length - 1 : current - 1);
    } else if (event.key === "Enter") {
      if (shown && active >= 0 && options[active]) { event.preventDefault(); pick(options[active]); }
      else if (onSubmitText) { event.preventDefault(); setOpen(false); onSubmitText(value); }
      else {
        event.preventDefault();
        const text = value.trim().toLowerCase();
        const exact = options.filter(option => option.label.toLowerCase() === text || option.key === text);
        if (exact.length === 1) pick(exact[0]);
        else dismiss();
      }
    } else if (event.key === "Escape") {
      if (open) { event.preventDefault(); dismiss(); }
    }
  };
  return <div className={clsx(styles.combo, className)}>
    <label htmlFor={id}><AtlasHidden>{label}</AtlasHidden></label>
    <div className={styles.comboField}>
      {icon ? <span className={styles.comboIcon} aria-hidden="true">{icon}</span> : null}
      <input id={id} className={styles.comboInput} role="combobox" type="text" autoComplete="off" spellCheck={false}
        aria-expanded={shown} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        value={value} placeholder={placeholder} disabled={disabled} maxLength={onSubmitText ? undefined : 100}
        aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
        onChange={event => { onText(event.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)} onBlur={dismiss} onKeyDown={onKeyDown} />
      {clearLabel && value && onSubmitText ? <button type="button" className={styles.comboClear} aria-label={clearLabel}
        onClick={() => { document.getElementById(id)?.focus(); dismiss(); onSubmitText(""); }}><X size={16} aria-hidden="true" /></button> : null}
      {busy ? <span className={styles.comboBusy} aria-hidden="true" /> : null}
    </div>
    {error ? <p className={styles.warning} role="alert" id={`${id}-error`}>{error}</p> : null}
    <ul ref={list} id={listId} role="listbox" aria-label={label} className={styles.comboList} hidden={!shown} onMouseDown={event => event.preventDefault()}>
      {options.map((option, index) => <li key={option.key} id={`${listId}-${index}`} role="option" aria-selected={index === active}
        className={styles.comboOption} onMouseMove={() => setActive(index)} onClick={() => pick(option)}>{option.render ?? option.label}</li>)}
      {!options.length && empty ? <li role="presentation" className={styles.comboEmpty}>{empty}</li> : null}
    </ul>
  </div>;
}

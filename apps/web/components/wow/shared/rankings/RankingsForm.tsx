"use client";

import { useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";
import styles from "./rankings.module.css";

/**
 * Filters as a plain GET form (works without JavaScript). With it a changed select applies at once
 * and empty fields stay out of the URL.
 */
export function RankingsForm({ action, label, hash = "", clears = {}, children }: {
  action: string;
  label: string;
  /** Where the page stands after a change, e.g. "#list". */
  hash?: string;
  /** Fields that lose their meaning when another one changes: { role: "spec" }. */
  clears?: Record<string, string>;
  children: ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  function submit() {
    if (!form.current) return;
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(form.current)) {
      if (typeof value === "string" && value.trim()) params.set(name, value.trim());
    }
    const query = params.toString();
    router.push(`${action}${query ? `?${query}` : ""}${hash}`, { scroll: false });
  }
  return (
    <form
      ref={form}
      className={styles.form}
      action={action}
      method="get"
      aria-label={label}
      onChange={(event) => {
        if (!(event.target instanceof HTMLSelectElement)) return;
        const dependent = form.current?.elements.namedItem(clears[event.target.name] ?? "");
        if (dependent instanceof HTMLSelectElement) dependent.value = "";
        submit();
      }}
      onSubmit={(event) => { event.preventDefault(); submit(); }}
    >
      {children}
    </form>
  );
}

"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { compactQuery, searchTooLong } from "@/lib/platform/catalog/searchQuery";
import styles from "./searchPage.module.css";

export function SearchRouteForm({
  action,
  className,
  role,
  tabs,
  lengthError,
  label,
  maxUnits,
  children,
}: {
  action: string;
  className?: string;
  role?: string;
  lengthError?: string;
  label?: string;
  /** The Forever catalog limits queries in UTF-16 code units. */
  maxUnits?: number;
  tabs?: { query: string; label: string; choices: { current: boolean; href: string; title: string }[] };
  children: ReactNode;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const current = tabs?.query ?? "";
  const [draft, setDraft] = useState(current);
  const [navigation, setNavigation] = useState({ current, pending: null as string | null, revision: 0 });

  // Keep the live field, selection and edits while our own response arrives.
  // Clear and history navigation must instead restore the query from the URL.
  if (current !== navigation.current) {
    const restore = current !== navigation.pending;
    if (restore) setDraft(current);
    setNavigation({ current, pending: null, revision: navigation.revision + Number(restore) });
  }

  const tooLong = (text: string) => maxUnits ? compactQuery(text).length > maxUnits : searchTooLong(text);
  const rejected = Boolean(lengthError && tooLong(draft));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (typeof value !== "string") return;
      const text = key === "q" ? compactQuery(value) : value;
      if (text) params.append(key, text);
    });
    if (lengthError && tooLong(params.get("q") ?? "")) return;
    const requested = params.get("q") ?? "";
    setNavigation({ ...navigation, pending: requested === current ? null : requested });
    const query = params.toString();
    router.push(query ? `${action}?${query}` : action);
  };

  return <>
    <form key={navigation.revision} ref={form} action={action} className={className} role={role} aria-label={label} onSubmit={submit} onInput={(event) => {
      if (event.target instanceof HTMLInputElement && event.target.name === "q") {
        setDraft(event.target.value);
        event.target.setCustomValidity(lengthError && tooLong(event.target.value) ? lengthError : "");
      }
    }}>{children}
      {rejected ? <span className={styles.lengthError} role="alert">{lengthError}</span> : null}
    </form>
    {tabs ? <nav className={styles.kindTabs} aria-label={tabs.label}>
      {tabs.choices.map(({ current, href, title }) => {
        const [path, search] = href.split("?");
        const params = new URLSearchParams(search);
        const value = compactQuery(rejected ? tabs.query : draft);
        if (value && !tooLong(value)) params.set("q", value);
        return <Link key={href} prefetch={false} aria-current={current ? "page" : undefined}
          aria-disabled={rejected || undefined} onClick={(event) => {
            if (!rejected) return;
            event.preventDefault();
            form.current?.querySelector<HTMLInputElement>("input[name=q]")?.focus();
          }}
          href={params.size ? `${path}?${params}` : path}>{title}</Link>;
      })}
    </nav> : null}
  </>;
}

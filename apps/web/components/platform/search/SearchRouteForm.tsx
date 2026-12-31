"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { compactQuery, searchTooLong } from "@/lib/platform/catalog/searchQuery";
import styles from "./searchPage.module.css";

export function SearchRouteForm({
  action,
  className,
  role,
  tabs,
  lengthError,
  children,
}: {
  action: string;
  className?: string;
  role?: string;
  lengthError?: string;
  tabs?: { query: string; label: string; choices: { current: boolean; href: string; title: string }[] };
  children: ReactNode;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(tabs?.query ?? "");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (typeof value !== "string") return;
      const text = key === "q" ? compactQuery(value) : value;
      if (text) params.append(key, text);
    });
    const query = params.toString();
    router.push(query ? `${action}?${query}` : action);
  };

  return <>
    <form action={action} className={className} role={role} onSubmit={submit} onInput={(event) => {
      if (event.target instanceof HTMLInputElement && event.target.name === "q") {
        setDraft(event.target.value);
        event.target.setCustomValidity(lengthError && searchTooLong(event.target.value) ? lengthError : "");
      }
    }}>{children}
      {lengthError && searchTooLong(draft) ? <span className={styles.lengthError} role="alert">{lengthError}</span> : null}
    </form>
    {tabs ? <nav className={styles.kindTabs} aria-label={tabs.label}>
      {tabs.choices.map(({ current, href, title }) => {
        const [path, search] = href.split("?");
        const params = new URLSearchParams(search);
        if (compactQuery(draft)) params.set("q", compactQuery(draft));
        return <Link key={href} prefetch={false} aria-current={current ? "page" : undefined}
          href={params.size ? `${path}?${params}` : path}>{title}</Link>;
      })}
    </nav> : null}
  </>;
}

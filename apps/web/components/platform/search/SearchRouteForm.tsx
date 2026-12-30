"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import styles from "./searchPage.module.css";

export function SearchRouteForm({
  action,
  className,
  role,
  tabs,
  children,
}: {
  action: string;
  className?: string;
  role?: string;
  tabs?: { query: string; label: string; choices: { current: boolean; href: string; title: string }[] };
  children: ReactNode;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(tabs?.query ?? "");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (typeof value === "string" && value) params.append(key, value);
    });
    const query = params.toString();
    router.push(query ? `${action}?${query}` : action);
  };

  return <>
    <form action={action} className={className} role={role} onSubmit={submit} onInput={(event) => {
      if (tabs && event.target instanceof HTMLInputElement && event.target.name === "q") setDraft(event.target.value);
    }}>{children}</form>
    {tabs ? <nav className={styles.kindTabs} aria-label={tabs.label}>
      {tabs.choices.map(({ current, href, title }) => {
        const [path, search] = href.split("?");
        const params = new URLSearchParams(search);
        if (draft.trim()) params.set("q", draft.trim());
        return <Link key={href} prefetch={false} aria-current={current ? "page" : undefined}
          href={params.size ? `${path}?${params}` : path}>{title}</Link>;
      })}
    </nav> : null}
  </>;
}

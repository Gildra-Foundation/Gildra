"use client";
import { usePortalPath } from "@/components/platform/navigation/toolbarPath";

import { useEffect, useId, useState, type ReactNode } from "react";

import { accountPath, editionFor } from "@/lib/arcana/model";
import { connectAccount, reloadAccount, useArcana } from "@/lib/arcana/store";
import dynamic from "next/dynamic";
import Link from "next/link";
import { p, type Lang } from "@/lib/i18n-paths";

// Only a signed-in visitor has the menu, so guests never download it.
const AccountMenu = dynamic(() => import("@/components/arcana/AccountMenu").then((module) => module.AccountMenu), { ssr: false });

// Own copy instead of t() from @/lib/i18n: this chip hydrates on every page,
// and importing the shared dictionary put all of it in the global client chunk.
const words = {
  en: { checking: "Checking account…", signInWith: "Sign in with Battle.net", signIn: "Sign in", account: "Account", characters: "My characters" },
  ru: { checking: "Проверяем аккаунт…", signInWith: "Войти через Battle.net", signIn: "Войти", account: "Аккаунт", characters: "Мои персонажи" },
} as const;

type Ready = { state: "ready"; connected: boolean; name: string | null };
type Status = { state: "loading" } | Ready;

/** Last answer seen in this tab, shown straight away on the next page so the
 *  chip does not flash its placeholder on every navigation. Every mount still
 *  asks the server again; the session is never assumed. */
let lastReady: Ready | null = null;
/** The request in flight: chips mounting together share one answer. */
let inFlight: Promise<Ready> | null = null;

function requestStatus(): Promise<Ready> {
  inFlight ??= fetch("/api/auth/status", { cache: "no-store", credentials: "same-origin" })
    .then(async (response) => {
      if (!response.ok) throw new Error("Account status unavailable");
      const value: unknown = await response.json();
      const body = (value && typeof value === "object" ? value : {}) as { connected?: unknown; accountName?: unknown; owner?: unknown };
      const connected = body.connected === true;
      const accountName = typeof body.accountName === "string" ? body.accountName.trim() : "";
      void connectAccount(connected && typeof body.owner === "string" ? body.owner : "");
      lastReady = { state: "ready", connected, name: connected && accountName ? accountName : null };
      return lastReady;
    })
    .finally(() => { inFlight = null; });
  return inFlight;
}

/**
 * The header's real account control. It asks GET /api/auth/status (always
 * no-store) once on mount and never invents a name:
 *  - loading: same-size placeholder (the label slot has a fixed width, see
 *    `.user-name` in components/layout/chrome.css; the hidden "Sign in" inside
 *    lets a header size it to that word instead), so the header does not shift;
 *  - signed out (or the status call failed): a "Sign in" link to /login;
 *  - Battle.net connected: the active hero and private account menu.
 *
 * Styling hooks default to the TopNav chip (`.user` / `.avatar` / `.user-name`);
 * other headers pass their own classes.
 */
export function AccountChip({
  lang,
  className = "user",
  avatarClassName = "avatar",
  labelClassName = "user-name",
  avatarContent,
  initial = false,
  trailing,
  reuse = false,
}: {
  lang: Lang;
  className?: string;
  avatarClassName?: string;
  labelClassName?: string;
  /** Decorative glyph inside the avatar ring (none by default). */
  avatarContent?: ReactNode;
  /** Signed in, the avatar shows the first letter of the account name instead of the glyph. */
  initial?: boolean;
  /** Decorative arrow/caret shown after the label (kept in every state for a stable width). */
  trailing?: ReactNode;
  /** A second chip of the same page (the phone menu): it shows the answer the bar's chip already has. */
  reuse?: boolean;
}) {
  const w = words[lang];
  const menuId = useId();
  const path = usePortalPath();
  const { account } = useArcana();
  const hero = account[editionFor(path, account.edition)];
  const [status, setStatus] = useState<Status>({ state: "loading" });

  useEffect(() => {
    let live = true;
    if (lastReady) setStatus(lastReady);
    if (reuse && lastReady) return;
    const refresh = () => {
      requestStatus().then(ready => { if (live) setStatus(ready); })
        .catch(() => {
          void connectAccount("");
          lastReady = null;
          if (live) setStatus({ state: "ready", connected: false, name: null });
        });
    };
    refresh();
    const changes = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("arcana") : null;
    const session = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("next-auth") : null;
    if (changes) changes.onmessage = reloadAccount;
    if (session) session.onmessage = refresh;
    window.addEventListener("focus", refresh);
    return () => {
      live = false;
      window.removeEventListener("focus", refresh);
      session?.close();
      changes?.close();
    };
  }, [reuse]);

  const avatar = <span className={avatarClassName} aria-hidden="true">{avatarContent}</span>;

  if (status.state === "loading") {
    return (
      <span className={`${className} user-pending`} aria-busy="true">
        {avatar}
        <span className={labelClassName} aria-hidden="true"><i className="user-skel">{w.signIn}</i></span>
        <span className="sr-only">{w.checking}</span>
        {trailing}
      </span>
    );
  }

  if (!status.connected) {
    return (
      <Link className={className} href={p(lang, accountPath(editionFor(path, account.edition)))} prefetch={false} aria-label={w.signInWith}>
        {avatar}
        <span className={labelClassName}>{w.signIn}</span>
        {trailing}
      </Link>
    );
  }

  const label = hero?.name ?? status.name ?? w.account;
  const letter = initial ? Array.from(label)[0]?.toLocaleUpperCase(lang) : null;
  return <>
    <button type="button" className={className} data-signed-in="" popoverTarget={menuId}
      aria-label={w.account + " · " + label} title={label}>
      {letter ? <span className={avatarClassName} aria-hidden="true">{letter}</span> : avatar}
      <span className={labelClassName}>{label}</span>
      {trailing}
    </button>
    <AccountMenu lang={lang} id={menuId} />
  </>;
}

"use client";
import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { wowPortalFor, wowPortalHref, wowPortals, type WowPortalId } from "@/lib/games/wowPortals";
import { useToolbarPath } from "./toolbarPath";
import styles from "./wowVersionStrip.module.css";

/**
 * The game versions in the bar's brand row (and in the phone sheet): the live game, Forever and Mists of Pandaria Classic.
 * The address names the version; a switch keeps the reader in the same section when the version has it.
 * The chosen version lights up on the click, before its page arrives.
 */
export function WowVersionStrip({ variant = "bar" }: { variant?: "bar" | "sheet" }) {
  const path = useToolbarPath();
  const lang = /^\/ru(?:\/|$)/.test(path) ? "ru" : "en";
  const current = wowPortalFor(path);
  const [chosen, setChosen] = useState<{ id: WowPortalId; from: string } | null>(null);
  // A choice holds until the address has moved on (or another one is made).
  const shown = chosen && chosen.from === path ? chosen.id : current.id;
  const choose = (event: MouseEvent<HTMLAnchorElement>, id: WowPortalId) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || id === shown) return;
    setChosen({ id, from: path });
  };

  return <nav className={styles.strip} data-variant={variant} aria-label={lang === "ru" ? "Версии World of Warcraft" : "World of Warcraft versions"}
    data-atlas-scope data-wow-version-strip={variant === "bar" ? "" : undefined}>
    <ul className={styles.list}>
      {wowPortals.map(portal => <li key={portal.id}>
        <Link className={styles.version} href={wowPortalHref(lang, portal, path)} prefetch={false} data-version={portal.id}
          aria-current={portal.id === current.id ? "true" : undefined} data-shown={portal.id === shown || undefined}
          onClick={(event) => choose(event, portal.id)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- an 18 px emblem; the optimiser would only add a request hop */}
          <img className={styles.emblem} src={portal.emblem} alt="" width={18} height={18} decoding="async" />
          <span className={styles.full}>{portal.label[lang]}</span>
          <span className={styles.short}>{portal.shortLabel[lang]}</span>
        </Link>
      </li>)}
    </ul>
  </nav>;
}

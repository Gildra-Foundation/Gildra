"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSection } from "@gildra/atlas-ui/AtlasSection";
import { popularTools } from "@/components/platform/search/popularTools";
import { loadIndex, openSiteSearch } from "@/components/platform/search/siteSearchIndex";
import { searchIndex, type SiteSearchHit } from "@/components/platform/search/siteSearchMatch";
import styles from "./notFoundSuggestions.module.css";

const copy = {
  en: { title: "Maybe you were looking for", popular: "Popular pages", search: "Search the site" },
  ru: { title: "Возможно, вы искали", popular: "Популярные страницы", search: "Искать на сайте" },
};

// Service addresses (dev galleries, API, bots probing for CMSs) get no guesses: "/dev" is not "Devastation".
const servicePath = /^\/(?:ru\/)?(?:(?:dev|api|admin|cgi-bin)(?:\/|$)|_next\/|wp-|\.)|\.(?:php|aspx?|env|xml|txt)$/i;
// The hero already offers these two pages.
const heroPages = new Set(["/", "/wow/mythic-plus"]);

const subscribe = () => () => {};
const pathOf = () => window.location.pathname;

/** Words of the lost address: "/ru/wow/raid/voidspire-boss" → "voidspire boss". */
function wordsOf(path: string) {
  const segments = path.replace(/^\/ru(?=\/|$)/, "").split("/").filter(Boolean).map((segment) => decodeURIComponent(segment));
  const last = segments.at(-1) ?? "";
  return { last: last.replace(/[-_]+/g, " "), all: segments.join(" ").replace(/[-_]+/g, " ") };
}

/** 404 helper: pages whose names match the lost address (or the main tools), and the quick search with it. */
export function NotFoundSuggestions() {
  const path = useSyncExternalStore(subscribe, pathOf, () => "");
  const ru = /^\/ru(?:\/|$)/.test(path);
  const text = copy[ru ? "ru" : "en"];
  const [hits, setHits] = useState<SiteSearchHit[] | null>(null);
  const { last, all } = wordsOf(path);

  useEffect(() => {
    if (!path || servicePath.test(path)) return;
    let alive = true;
    loadIndex().then((index) => {
      if (!alive) return;
      const entries = index[ru ? "ru" : "en"];
      // The last segment first, then each of its words, then every word of the path.
      const tries = [last, ...last.split(" "), ...all.split(" ")].filter((word, position, list) => word.length > 3 && list.indexOf(word) === position && !/^(wow|ru)$/.test(word));
      const found = new Map<string, SiteSearchHit>();
      for (const query of tries) {
        for (const hit of searchIndex(entries, query, 6)) {
          // Two zones of one name (Draenor and Outland) read as the same line twice.
          const twin = [...found.values()].some((other) => other.t === hit.t && other.s === hit.s);
          if (!found.has(hit.h) && !twin && !heroPages.has(hit.h)) found.set(hit.h, hit);
        }
        if (found.size >= 6) break;
      }
      setHits([...found.values()].slice(0, 6));
    }, () => { if (alive) setHits([]); });
    return () => { alive = false; };
  }, [path, ru, last, all]);

  if (!path) return null;
  const prefix = ru ? "/ru" : "";
  // Without matches (or while the index loads): the site's main tools.
  const links = hits?.length
    ? hits.map((hit) => ({ href: hit.h, title: hit.t, kind: hit.s }))
    : popularTools(ru ? "ru" : "en").filter((tool) => !heroPages.has(tool.href)).slice(0, 9).map((tool) => ({ href: tool.href, title: tool.label[ru ? "ru" : "en"], kind: "" }));
  return (
    <AtlasSection title={hits?.length ? text.title : text.popular}
      aside={<AtlasButton icon={<Search aria-hidden="true" />} onClick={() => openSiteSearch(last)}>{text.search}</AtlasButton>}>
      <ul className={styles.list}>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={`${prefix}${link.href}`} className={styles.link}>
              <span className={styles.title}>{link.title}</span>
              {link.kind ? <span className={styles.kind}>{link.kind}</span> : null}
              <ArrowRight aria-hidden="true" className={styles.arrow} />
            </Link>
          </li>
        ))}
      </ul>
    </AtlasSection>
  );
}

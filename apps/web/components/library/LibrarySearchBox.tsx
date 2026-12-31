"use client";

import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { AtlasInput } from "@gildra/atlas-ui/AtlasField";
import { ResilientImage } from "@/components/media/ResilientImage";
import { recordName } from "@/components/database/CatalogRecordRow";
import { CatalogGlyph } from "@/components/database/CatalogGlyph";
import { libraryCardCopy } from "@/components/library/libraryCardCopy";
import { librarySuggestionFilters, matchLibraryDatasets, type LibraryRecordView } from "@/components/library/libraryRecordView";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import { isCancelled, requestJson } from "@/lib/client/request";
import type { Lang } from "@/lib/i18n-paths";
import { searchIdOutOfRange, searchTooShort } from "@/lib/platform/catalog/searchQuery";
import styles from "./librarySearchBox.module.css";

export type LibrarySearchSection = { slug: string; name: string; href: string; iconUrl?: string; iconSymbol?: string };

type Option = { kind: "section"; key: string; href: string; section: LibrarySearchSection }
  | { kind: "record"; key: string; href: string; record: LibraryRecordView }
  | { kind: "clear"; key: string; href: string }
  | { kind: "all"; key: string };

const DEBOUNCE = 140;

/**
 * The library search field with instant suggestions (WAI-ARIA combobox): after
 * two letters it lists matching sections (landing), after three records — the whole
 * library, or one `dataset` — with their icons and quality colours. Arrows move,
 * Enter opens the highlighted entry or submits the surrounding GET form
 * (which still works without JavaScript), Escape closes.
 */
export function LibrarySearchBox({ lang, id, name = "q", defaultValue = "", placeholder, dataset, product = "wow", sections = [], required, className }: {
  lang: Lang; id: string; name?: string; defaultValue?: string; placeholder?: string;
  /** Suggest only records of this dataset. */
  dataset?: string;
  product?: string;
  /** Sections the landing suggests by name above the records. */
  sections?: LibrarySearchSection[];
  required?: boolean;
  className?: string;
}) {
  const copy = libraryCardCopy[lang];
  const router = useRouter();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const cache = useRef(new Map<string, LibraryRecordView[]>());
  const [query, setQuery] = useState(defaultValue);
  const [filters, setFilters] = useState("");
  const [result, setResult] = useState<{ key: string; records: LibraryRecordView[] }>({ key: "", records: [] });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const refresh = (field: HTMLInputElement) => {
    if (dataset && field.form) setFilters(librarySuggestionFilters(new FormData(field.form)));
    setActive(-1);
    setOpen(true);
  };
  const refreshOnHydration = useEffectEvent(refresh);

  const trimmed = query.trim();
  const key = `${lang}|${dataset ?? ""}|${product}|${filters}|${trimmed.toLocaleLowerCase()}`;
  // Records of an older query are not shown under a newer one; the field is busy until they arrive.
  const searchable = trimmed !== "" && !searchTooShort(trimmed) && !searchIdOutOfRange(trimmed);
  const records = searchable && result.key === key ? result.records : [];
  const busy = open && searchable && result.key !== key;
  const matchedSections = matchLibraryDatasets(sections, trimmed);
  const options: Option[] = [
    ...matchedSections.map((section): Option => ({ kind: "section", key: `s:${section.slug}`, href: section.href, section })),
    ...records.map((record): Option => ({ kind: "record", key: `r:${record.id}`, href: record.href, record })),
    ...(searchable ? [{ kind: "all", key: "all" } as const] : []),
    ...(dataset && filters && searchable && !busy && !records.length ? [{
      kind: "clear", key: "clear", href: `${lang === "ru" ? "/ru" : ""}/library/${encodeURIComponent(dataset)}?${new URLSearchParams({ q: trimmed, product })}`,
    } as const] : []),
  ];
  const shown = open && options.length > 0;

  useEffect(() => {
    if (!open || !searchable) return;
    const controller = new AbortController();
    const cached = cache.current.get(key);
    const timer = window.setTimeout(() => {
      if (cached) { setResult({ key, records: cached }); setActive(-1); return; }
      const params = new URLSearchParams(filters);
      params.set("q", trimmed);
      params.set("lang", lang);
      params.set("product", product);
      if (dataset) params.set("dataset", dataset);
      requestJson<{ records: LibraryRecordView[] }>(`/api/platform/library/suggest?${params}`, { signal: controller.signal })
        .then(({ records: found }) => { cache.current.set(key, found); setResult({ key, records: found }); setActive(-1); })
        .catch((error: unknown) => { if (!isCancelled(error)) setResult({ key, records: [] }); });
    }, cached ? 0 : DEBOUNCE);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [dataset, filters, key, lang, open, product, searchable, trimmed]);

  // Letters typed before the page became interactive stay in the field.
  useEffect(() => {
    const saved = window.history.state?.libraryDraft;
    const restored = saved?.id === id && saved.address === location.href && typeof saved.query === "string" ? saved.query : "";
    const typed = input.current?.value || restored;
    if (typed && typed !== defaultValue) {
      setQuery(typed);
      if (input.current && document.activeElement === input.current) refreshOnHydration(input.current);
    }
  }, [defaultValue, id]);

  // The keyboard can shrink the visible viewport independently of the page.
  useLayoutEffect(() => {
    const menu = list.current;
    if (!shown || !menu) return;
    const viewport = window.visualViewport;
    const fit = () => {
      const bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const available = bottom - menu.getBoundingClientRect().top - 8;
      menu.style.setProperty("--list-space", `${Math.max(96, available)}px`);
    };
    fit();
    window.addEventListener("scroll", fit, { passive: true });
    window.addEventListener("resize", fit);
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      window.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
    };
  }, [shown]);

  useLayoutEffect(() => {
    if (!shown) return;
    list.current?.children[active]?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [active, shown]);

  // Prefetch the highlighted record so Enter opens it at once.
  const activeOption = shown && active >= 0 ? options[active] : undefined;
  useEffect(() => {
    if (activeOption && activeOption.kind !== "all") router.prefetch(activeOption.href);
  }, [activeOption, router]);

  const submit = () => {
    setOpen(false);
    const form = input.current?.form;
    if (form) form.requestSubmit();
  };

  // Scope the draft to this history entry so a fresh visit starts clean.
  const rememberDraft = () => {
    window.history.replaceState({ ...window.history.state, libraryDraft: { id, address: location.href, query } }, "");
    setOpen(false);
  };

  const choose = (option: Option) => {
    if (option.kind === "all") { submit(); return; }
    setOpen(false);
    if (option.kind === "clear") {
      // Unsubmitted levels can outlive a navigation, even when the new URL is identical.
      input.current?.form?.querySelectorAll<HTMLInputElement>("[data-level-range] input").forEach((field) => {
        field.value = "";
        field.dispatchEvent(new Event("input", { bubbles: true }));
      });
      setFilters("");
    }
    if (option.kind === "record" || option.kind === "section") rememberDraft();
    router.push(option.href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!options.length) return;
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => {
        const next = current + step;
        return next >= options.length ? -1 : next < -1 ? options.length - 1 : next;
      });
    } else if (event.key === "Enter" && activeOption) {
      event.preventDefault();
      choose(activeOption);
    } else if (event.key === "Escape") {
      if (shown) { event.preventDefault(); setOpen(false); }
    }
  };

  return (
    <div className={`${styles.box} ${className ?? ""}`} data-open={shown || undefined}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
      <AtlasInput ref={input} id={id} name={name} type="search" icon={<Search />} value={query} placeholder={placeholder} autoComplete="off" maxLength={200} required={required}
        role="combobox" aria-autocomplete="list" aria-expanded={shown} aria-controls={listId} aria-busy={busy || undefined}
        aria-activedescendant={activeOption ? `${listId}-${activeOption.key}` : undefined}
        onChange={(event) => { setQuery(event.target.value); refresh(event.currentTarget); }} onFocus={(event) => refresh(event.currentTarget)} onKeyDown={onKeyDown} />
      <ul ref={list} id={listId} role="listbox" aria-label={copy.suggestionsLabel} className={styles.list} hidden={!shown}>
        {options.map((option, index) => {
          const selected = index === active;
          const common = { id: `${listId}-${option.key}`, role: "option", "aria-selected": selected, className: styles.option, "data-kind": option.kind,
            onMouseMove: () => setActive(index), onMouseDown: (event: MouseEvent) => event.preventDefault() } as const;
          if (option.kind === "clear" || option.kind === "all") {
            return (
              <li key={option.key} {...common} data-kind="all" onClick={() => choose(option)}>
                <span className={styles.allIcon} aria-hidden="true"><Search /></span>
                <span className={styles.name}>{option.kind === "clear" ? copy.withoutFilters : copy.allResults(trimmed)}</span>
                <ArrowRight className={styles.go} aria-hidden="true" />
              </li>
            );
          }
          const first = index === 0 || options[index - 1].kind !== option.kind;
          const group = first ? <span className={styles.group} aria-hidden="true">{option.kind === "section" ? copy.sections : copy.records}</span> : null;
          if (option.kind === "section") {
            return (
              <li key={option.key} {...common} data-first={first || undefined}>
                {group}
                <Link href={option.href} prefetch={false} tabIndex={-1} className={styles.link} onClick={rememberDraft}>
                  <span className={styles.icon} aria-hidden="true">
                    <ResilientImage src={option.section.iconUrl} alt="" width={28} height={28} loading="lazy" fallback={option.section.iconSymbol ? <CatalogGlyph symbol={option.section.iconSymbol} /> : <ArrowRight />} />
                  </span>
                  <span className={styles.name}>{option.section.name}</span>
                </Link>
              </li>
            );
          }
          const record = option.record;
          const colour = record.quality !== undefined ? itemQualityColors[record.quality as keyof typeof itemQualityColors] : undefined;
          const meta = [record.typeLabel, record.spellContext, record.itemLevel ? copy.levelShort(record.itemLevel) : null, record.slot].filter(Boolean).join(" · ");
          return (
            <li key={option.key} {...common} data-first={first || undefined}
              style={colour ? { "--record-quality": colour.frame, "--record-quality-text": colour.text } as CSSProperties : undefined}>
              {group}
              <Link href={record.href} prefetch={false} tabIndex={-1} className={styles.link} onClick={rememberDraft}>
                <span className={styles.icon} data-quality={colour ? record.quality : undefined} aria-hidden="true">
                  <ResilientImage src={record.iconUrl} alt="" width={28} height={28} loading="lazy" fallback={<CatalogGlyph symbol="#ic-gem" />} />
                </span>
                <span className={styles.text}>
                  <span className={styles.name}>{recordName(record.name)}</span>
                  <span className={styles.meta}>{meta}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

"use client";
import { useEffect, useId, useState, type ReactNode } from "react";
import Markdown from "react-markdown";
import { RecordPreviewButton } from "@/components/database/RecordPreviewButton";
import { LibraryHoverPreview } from "@/components/library/LibraryHoverPreview";
import type { Lang } from "@/lib/i18n-paths";
import { Build } from "./Build";
import { Pins, readPins } from "./Pins";
import s from "./articles.module.css";
import b from "./blocks.module.css";

export function RecordLink({
  id,
  type,
  href,
  lang,
  children,
}: {
  id: string;
  type: string;
  href: string;
  lang: Lang;
  children: ReactNode;
}) {
  const ru = lang === "ru";
  const [record, set] = useState<{
    iconUrl?: string;
    name: string;
    externalId: number;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    fetch(
      "/api/catalog/entities/" + id + "?locale=" + (ru ? "ru_RU" : "en_US"),
      { signal: controller.signal },
    )
      .then((r) => (r.ok ? r.json() : null))
      .then(set)
      .catch(() => {});
    return () => controller.abort();
  }, [id, ru]);
  const label =
    (ru ? "Подсказка — " : "Preview — ") + (record?.name || children);
  return (
    <span
      className={b.record}
      data-hover-preview={id}
      data-hover-icon={record?.iconUrl}
    >
      <a href={href}>
        {record?.iconUrl && (
          <img className={b.icon} src={record.iconUrl} alt="" />
        )}
        {children}
      </a>
      <RecordPreviewButton
        id={id}
        externalId={record?.externalId ?? 0}
        type={type}
        lang={lang}
        iconUrl={record?.iconUrl}
        className={b.eye}
        labels={{
          label,
          loading: ru ? "Загрузка…" : "Loading…",
          retry: ru ? "Повторить" : "Retry",
          error: ru ? "Нет данных" : "Unavailable",
        }}
      />
    </span>
  );
}
export function embedded(href: string, lang: Lang) {
  if (!/^\/(ru\/)?(talents|wow\/map)\//.test(href)) return null;
  const url = new URL(href, "https://dev.wowarcana.com");
  const code = url.searchParams.get("import") || url.searchParams.get("build");
  if (code && url.pathname.includes("/talents/"))
    return <Build key={code} lang={lang} code={code} />;
  const map = url.pathname.match(/\/wow\/map\/(\d+)-/);
  const pins = readPins(url.searchParams);
  return map && pins.length ? (
    <Pins key={href} lang={lang} id={Number(map[1])} pins={pins} />
  ) : null;
}
export function Body({
  text,
  cover,
  lang,
}: {
  text: string;
  cover: string;
  lang: Lang;
}) {
  const root = useId();
  const ru = lang === "ru";
  const sections: { title: string; id: string; level: number }[] = [];
  let fence = "";
  text.split("\n").forEach((line, i) => {
    const block = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (block) {
      if (!fence) fence = block[1];
      else if (block[1].startsWith(fence)) fence = "";
      return;
    }
    if (fence) return;
    const match = line.match(/^ {0,3}(#{1,3})\s+(.+)/);
    if (match)
      sections.push({
        id: "section-" + (i + 1),
        level: match[1].length,
        title: match[2]
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .replace(/[*_`]/g, "")
          .trim(),
      });
  });
  return (
    <>
      <div id={root}>
        {cover && /^https:\/\//i.test(cover) && (
          <img
            className={s.coverArt}
            src={cover}
            referrerPolicy="no-referrer"
            alt=""
          />
        )}
        <div className={s.reading} data-index={sections.length > 1}>
          {sections.length > 1 && (
            <nav className={b.toc} aria-label={ru ? "Содержание" : "Contents"}>
              <strong>{ru ? "Содержание" : "Contents"}</strong>
              {sections.map((h) => (
                <a key={h.id} href={"#" + h.id} data-sub={h.level === 3}>
                  {h.title}
                </a>
              ))}
            </nav>
          )}
          <div className={s.prose}>
            <Markdown
              skipHtml
              components={{
                h1: ({ children, node }) => (
                  <h2 id={"section-" + node?.position?.start.line}>
                    {children}
                  </h2>
                ),
                h2: ({ children, node }) => (
                  <h2 id={"section-" + node?.position?.start.line}>
                    {children}
                  </h2>
                ),
                h3: ({ children, node }) => (
                  <h3 id={"section-" + node?.position?.start.line}>
                    {children}
                  </h3>
                ),
                p: ({ node, children }) => {
                  const el =
                    node?.children.length === 1 ? node.children[0] : null;
                  if (
                    el?.type === "element" &&
                    el.tagName === "a" &&
                    typeof el.properties.href === "string"
                  ) {
                    const widget = embedded(el.properties.href, lang);
                    if (widget) return widget;
                  }
                  return <p>{children}</p>;
                },
                a: ({ href, children }) => {
                  const match = href?.match(
                    /^\/(?:ru\/)?library\/(items|spells)\/([a-f0-9-]{36})\//,
                  );
                  return match && href ? (
                    <RecordLink
                      key={match[2]}
                      id={match[2]}
                      type={match[1] === "items" ? "item" : "spell"}
                      href={href}
                      lang={lang}
                    >
                      {children}
                    </RecordLink>
                  ) : (
                    <a href={href}>{children}</a>
                  );
                },
                img: ({ src, alt }) =>
                  typeof src === "string" && /^https:\/\//i.test(src) ? (
                    <img
                      src={src}
                      alt={alt || ""}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  ) : null,
              }}
            >
              {text}
            </Markdown>
          </div>
        </div>
      </div>
      <LibraryHoverPreview
        rootId={root}
        lang={lang}
        loadingLabel={ru ? "Загрузка…" : "Loading…"}
      />
    </>
  );
}

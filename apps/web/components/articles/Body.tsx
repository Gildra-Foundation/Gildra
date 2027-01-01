"use client";
import { useId, type ReactNode } from "react";
import Markdown from "react-markdown";
import { RecordPreviewButton } from "@/components/database/RecordPreviewButton";
import { LibraryHoverPreview } from "@/components/library/LibraryHoverPreview";
import { useRequest } from "@/lib/client/useRequest";
import type { Lang } from "@/lib/i18n-paths";
import { blocksCopy } from "./blocksCopy";
import { Build } from "./Build";
import { Pins, readPins } from "./Pins";
import { sectionsOf } from "./sections";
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
  const copy = blocksCopy[lang];
  const { data: record } = useRequest<{
    iconUrl?: string;
    name: string;
    externalId: number;
  }>("/api/catalog/entities/" + id + "?locale=" + (lang === "ru" ? "ru_RU" : "en_US"));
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
        href={href}
        id={id}
        externalId={record?.externalId ?? 0}
        type={type}
        lang={lang}
        iconUrl={record?.iconUrl}
        className={b.eye}
        labels={{
          label: copy.preview + (record?.name || children),
          loading: copy.loading,
          retry: copy.retry,
          error: copy.unavailable,
        }}
      />
    </span>
  );
}
export function embedded(href: string, lang: Lang) {
  if (!/^\/(ru\/)?(talents|wow\/map)\//.test(href)) return null;
  const url = new URL(href, "https://wowarcana.com");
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
  const copy = blocksCopy[lang];
  const sections = sectionsOf(text);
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
            <nav className={b.toc} aria-label={copy.contents}>
              <strong>{copy.contents}</strong>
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
        loadingLabel={copy.loading}
      />
    </>
  );
}

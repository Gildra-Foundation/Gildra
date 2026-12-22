import { wordCount, minutes } from "@/lib/articles/model";
import { Feed } from "./Feed";
import { auth } from "@/auth";
import { accountKey } from "@/lib/arcana/owner";
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  AtlasFillGrid,
  AtlasFrame,
  AtlasHero,
  AtlasLinkButton,
} from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { JsonLd } from "@/lib/seo/jsonld";
import { clipDescription, pageOpenGraph, SITE_CARD } from "@/lib/seo/metadata";
import { fitTitle, pageWords } from "@/lib/seo/pageWords";
import { articles, role, candidate, origin } from "@/lib/articles/access";
import { drafts, published } from "@/lib/articles/storage";
import { Editor } from "./Editor";
import { Body } from "./Body";
import s from "./articles.module.css";

const words = {
  ru: {
    name: "Статьи",
    editor: "Редактор статей",
    intro: "Гайды, разборы обновлений и советы по World of Warcraft.",
    empty: "На русском статей пока нет.",
    other: (count: number) => `Читать на английском (${count})`,
    updated: "Обновлено",
    minutes: "мин чтения",
    related: "Читайте также",
    dateLocale: "ru-RU",
    edit: "Редактировать",
  },
  en: {
    name: "Articles",
    editor: "Article editor",
    intro: "World of Warcraft guides, patch analysis and tips.",
    empty: "No articles in English yet.",
    other: (count: number) => `Read in Russian (${count})`,
    updated: "Updated",
    minutes: "min read",
    related: "Read next",
    dateLocale: "en-GB",
    edit: "Edit",
  },
};
const read = cache((lang: Lang, slug?: string) => {
  const db = articles();
  try {
    return published(db, lang, slug);
  } finally {
    db.close();
  }
});
const closed = origin !== "https://wowarcana.com";
export function meta(lang: Lang, slug?: string): Metadata {
  const list = read(lang, slug);
  const a = slug ? list[0] : undefined;
  if (slug && !a) notFound();
  const page = pageWords["/articles"][lang];
  const title = a ? fitTitle(`${a.seo || a.title} — WowArcana`, a.seo || a.title) : page.title;
  const description = clipDescription(a ? a.description || a.summary : page.description);
  const path = "/articles" + (slug ? "/" + slug : "");
  // An article is written in one language; its twin is the other language's article at the same address.
  const other = lang === "ru" ? "en" : "ru";
  const languages = list.length && read(other, slug).length
    ? { en: path, ru: "/ru" + path, "x-default": path }
    : { [lang]: p(lang, path), "x-default": p(lang, path) };
  return {
    title,
    description,
    // A list without articles is an empty page: out of search until the first one in this language.
    robots: closed ? { index: false, follow: false } : { index: list.length > 0, follow: true },
    alternates: { canonical: p(lang, path), languages },
    openGraph: {
      ...pageOpenGraph(lang, { title, description, path: p(lang, path), type: a ? "article" : "website" }),
      images: a?.cover ? [a.cover] : [SITE_CARD],
      ...(a ? { publishedTime: a.published, modifiedTime: a.modified, authors: [a.author] } : {}),
    },
  };
}
export async function Page({
  lang,
  slug,
  editor = false,
}: {
  lang: Lang;
  slug?: string;
  editor?: boolean;
}) {
  const t = words[lang],
    root = p(lang, "/articles");
  const editorAllowed = await role(!slug && !editor);
  if (editor && !editorAllowed) notFound();
  const list = editor ? [] : read(lang, slug);
  const a = slug ? list[0] : undefined;
  if (slug && !a) notFound();
  const date = (v: string) =>
    new Date(v).toLocaleDateString(words[lang].dateLocale, {
      dateStyle: "long",
      timeZone: "UTC",
    });
  const title = editor ? t.editor : a?.title || t.name;
  const crumbs = [
    { label: "WowArcana", href: p(lang, "/") },
    ...(editor || a ? [{ label: t.name, href: root }] : []),
    { label: title },
  ];
  const edit =
    editorAllowed && !editor ? (
      <AtlasLinkButton
        variant="primary"
        className={s.editAction}
        prefetch={false}
        href={root + "/editor" + (a ? "?post=" + a.slug : "")}
      >
        <span className={s.editLabel}>{a ? t.edit : t.editor}</span>
      </AtlasLinkButton>
    ) : undefined;
  return (
    <AtlasFrame
      lang={lang}
      scene="archive"
      className={s.archive}
    >
      <AtlasHero
        title={title}
        breadcrumbs={crumbs}
        lede={editor ? undefined : a?.summary || t.intro}
        toolbar={!a ? edit : undefined}
      />
      {editor ? (
        <Writer lang={lang} owner={editorAllowed === "owner"} />
      ) : a ? (
        <article className={s.reader}>
          <div className={s.info}>
            <div className={s.byline}>
              {a.category && <strong>{a.category}</strong>}
              <span>{a.author}</span>
              <time dateTime={a.published}>{date(a.published)}</time>
              {date(a.modified) !== date(a.published) && (
                <span>
                  {t.updated}{" "}
                  <time dateTime={a.modified}>{date(a.modified)}</time>
                </span>
              )}
              <span>
                {minutes(wordCount(a.body))}{" "}
                {t.minutes}
              </span>
            </div>
            {edit}
          </div>
          <div>
            <JsonLd
              data={{
                "@context": "https://schema.org",
                "@type": "Article",
                headline: a.title,
                description: a.description || a.summary,
                author: { "@type": "Person", name: a.author },
                datePublished: a.published,
                dateModified: a.modified,
                inLanguage: lang,
                image: a.cover ? [a.cover] : undefined,
                mainEntityOfPage: origin + root + "/" + a.slug,
                publisher: { "@type": "Organization", name: "WowArcana" },
              }}
            />
            <Body lang={lang} text={a.body} cover={a.cover} />
            <Related lang={lang} slug={a.slug} category={a.category} />
          </div>
        </article>
      ) : list.length ? (
        <Feed
          lang={lang}
          items={list.map(
            ({
              title,
              summary,
              slug,
              category,
              author,
              cover,
              published,
              body,
            }) => ({
              title,
              summary,
              slug,
              category,
              author,
              cover,
              published,
              count: wordCount(body),
            }),
          )}
        />
      ) : (
        <Empty lang={lang} />
      )}
    </AtlasFrame>
  );
}
/** No articles in this language: one line, and the way to the other language's list when it has some. */
function Empty({ lang }: { lang: Lang }) {
  const other = lang === "ru" ? "en" : "ru";
  const count = read(other).length;
  return (
    <div className={s.none}>
      <p>{words[lang].empty}</p>
      {count ? <AtlasLinkButton href={p(other, "/articles")} prefetch={false}>{words[lang].other(count)}</AtlasLinkButton> : null}
    </div>
  );
}
async function Writer({ lang, owner }: { lang: Lang; owner: boolean }) {
  const key = accountKey((await auth())?.farmAccount);
  if (!key) notFound();
  const db = articles();
  try {
    return (
      <Editor
        scope={key}
        host={new URL(origin).host}
        pending={owner ? candidate() : undefined}
        lang={lang}
        entries={drafts(db, lang)}
      />
    );
  } finally {
    db.close();
  }
}

function Related({
  lang,
  slug,
  category,
}: {
  lang: Lang;
  slug: string;
  category?: string;
}) {
  const items = read(lang)
    .filter((post) => post.slug !== slug)
    .sort(
      (a, b) =>
        Number(!!category && b.category === category) -
        Number(!!category && a.category === category),
    )
    .slice(0, 3);
  if (!items.length) return null;
  const title = words[lang].related;
  return (
    <nav className={s.related} aria-label={title}>
      <h2>{title}</h2>
      <AtlasFillGrid as="ul" min={280} max={3}>{items.map((post) => (
        <a href={p(lang, "/articles/" + post.slug)} key={post.slug}>
          {post.cover && (
            <img
              src={post.cover}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          )}
          <span>{post.title}</span>
        </a>
      ))}</AtlasFillGrid>
    </nav>
  );
}

import { wordCount, minutes } from "@/lib/articles/model";
import { Feed } from "./Feed";
import { auth } from "@/auth";
import { accountKey } from "@/lib/arcana/owner";
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  AtlasFrame,
  AtlasHero,
  AtlasPanel,
  AtlasLinkButton,
} from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { JsonLd } from "@/lib/seo/jsonld";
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
    empty: "Пока нет опубликованных статей на русском языке.",
    updated: "Обновлено",
    edit: "Редактировать",
  },
  en: {
    name: "Articles",
    editor: "Article editor",
    intro: "World of Warcraft guides, patch analysis and tips.",
    empty: "No articles have been published in English yet.",
    updated: "Updated",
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
const robots = origin === "https://wowarcana.com" ? { index: true, follow: true } : { index: false, follow: false };
export function meta(lang: Lang, slug?: string): Metadata {
  const a = slug ? read(lang, slug)[0] : undefined;
  if (slug && !a) notFound();
  const title = (a?.seo || a?.title || words[lang].name) + " — WowArcana";
  const description = a?.description || a?.summary || words[lang].intro;
  const url = origin + p(lang, "/articles") + (slug ? "/" + slug : "");
  return {
    title,
    description,
    robots,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      ...(a
        ? {
            type: "article",
            publishedTime: a.published,
            modifiedTime: a.modified,
            authors: [a.author],
            images: a.cover ? [a.cover] : undefined,
          }
        : { type: "website" }),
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
    new Date(v).toLocaleDateString(lang === "ru" ? "ru-RU" : "en-GB", {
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
      still={editor}
      className={s.archive}
      artLayer={<span className={s.light} data-still={editor} />}
    >
      <AtlasHero
        className={s.headline}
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
                {lang === "ru" ? "мин чтения" : "min read"}
              </span>
            </div>
            {edit}
          </div>
          <div className={s.sheet}>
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
        <AtlasPanel>{t.empty}</AtlasPanel>
      )}
    </AtlasFrame>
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
  const title = lang === "ru" ? "Читайте также" : "Read next";
  return (
    <nav className={s.related} aria-label={title}>
      <h2>{title}</h2>
      {items.map((post) => (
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
      ))}
    </nav>
  );
}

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
const robots = { index: false, follow: false };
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
  return (
    <AtlasFrame
      lang={lang}
      scene="archive"
      still={editor}
      className={s.archive}
      artLayer={<span className={s.light} data-still={editor} />}
    >
      <AtlasHero
        title={title}
        breadcrumbs={crumbs}
        lede={editor ? undefined : a?.summary || t.intro}
        actions={
          editorAllowed && !editor ? (
            <AtlasLinkButton
              variant="primary"
              className={s.editAction}
              prefetch={false}
              href={root + "/editor" + (a ? "?post=" + a.slug : "")}
            >
              <span className={s.editLabel}>{a ? t.edit : t.editor}</span>
            </AtlasLinkButton>
          ) : undefined
        }
      />
      {editor ? (
        <Writer lang={lang} owner={editorAllowed === "owner"} />
      ) : a ? (
        <AtlasPanel as="article" className={s.reader}>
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
          <p className={s.byline}>
            {a.category && <>{a.category} · </>}
            {a.author} · {minutes(wordCount(a.body))}{" "}
            {lang === "ru" ? "мин" : "min"} ·{" "}
            <time dateTime={a.published}>{date(a.published)}</time>
            {a.modified !== a.published && (
              <>
                {" "}
                · {t.updated}{" "}
                <time dateTime={a.modified}>{date(a.modified)}</time>
              </>
            )}
          </p>
          <Body lang={lang} text={a.body} cover={a.cover} />
          <Related lang={lang} slug={a.slug} category={a.category} />
        </AtlasPanel>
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
          {post.title}
        </a>
      ))}
    </nav>
  );
}

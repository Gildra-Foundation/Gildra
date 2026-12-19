"use client";
import { useState } from "react";
import { AtlasArticleCard } from "@gildra/atlas-ui/AtlasArticleCard";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { minutes, type Article } from "@/lib/articles/model";
import { p, type Lang } from "@/lib/i18n-paths";
import s from "./articles.module.css";
type Card = Pick<
  Article,
  "title" | "summary" | "slug" | "category" | "author" | "published" | "cover"
> & { count: number };
export function Feed({ items, lang }: { items: Card[]; lang: Lang }) {
  const ru = lang === "ru";
  const [q, query] = useState("");
  const [category, choose] = useState("");
  const cats = Array.from(
    new Set(items.map((item) => item.category).filter(Boolean)),
  );
  const shown = items.filter(
    (item) =>
      (!category || category === item.category) &&
      [item.title, item.summary, item.author, item.category]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <div className={s.feed}>
      <div className={s.row}>
        <input
          type="search"
          value={q}
          aria-label={ru ? "Поиск по статьям" : "Search articles"}
          placeholder={ru ? "Поиск по статьям" : "Search articles"}
          onChange={(e) => query(e.target.value)}
        />
        {["", ...cats].map((c) => (
          <AtlasButton
            key={c}
            size="sm"
            aria-pressed={category === c}
            variant={category === c ? "primary" : "secondary"}
            onClick={() => choose(c)}
          >
            {c || (ru ? "Все" : "All")}
          </AtlasButton>
        ))}
      </div>
      {shown.length === 0 && (
        <p role="status">
          {ru ? "По этому запросу статей нет." : "No matching articles."}{" "}
          <AtlasButton
            size="sm"
            onClick={() => {
              query("");
              choose("");
            }}
          >
            {ru ? "Сбросить" : "Reset"}
          </AtlasButton>
        </p>
      )}
      <div className={s.cards}>
        {shown.map((post, i) => (
          <AtlasArticleCard
            locale={lang}
            key={post.slug}
            headingLevel={2}
            className={i === 0 ? s.lead : undefined}
            layout={
              i === 0 && post.cover
                ? "overlay"
                : post.cover
                  ? "vertical"
                  : "horizontal"
            }
            priority={i === 0}
            imageSrc={post.cover || undefined}
            href={p(lang, "/articles/" + post.slug)}
            title={post.title}
            excerpt={post.summary}
            kicker={[post.category, post.author].filter(Boolean).join(" · ")}
            published={post.published}
            readingMinutes={minutes(post.count)}
          />
        ))}
      </div>
    </div>
  );
}

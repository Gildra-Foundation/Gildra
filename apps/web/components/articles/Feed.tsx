"use client";
import { Search } from "lucide-react";
import { useState } from "react";
import { AtlasArticleCard } from "@gildra/atlas-ui/AtlasArticleCard";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { minutes, type Article } from "@/lib/articles/model";
import { p, type Lang } from "@/lib/i18n-paths";
import { feedCopy } from "./feedCopy";
import s from "./articles.module.css";
type Card = Pick<
  Article,
  "title" | "summary" | "slug" | "category" | "author" | "published" | "cover"
> & { count: number };
export function Feed({ items, lang }: { items: Card[]; lang: Lang }) {
  const t = feedCopy[lang];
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
  // A handful of articles is read at a glance: filters come with the rubrics, the search with a longer list.
  const rubrics = cats.length > 1;
  const searchable = items.length > 6;
  return (
    <div className={s.feed}>
      {rubrics || searchable ? <div className={s.bar}>
        {rubrics ? <div
          className={s.filters}
          role="group"
          aria-label={t.categories}
        >
          {["", ...cats].map((c) => (
            <AtlasButton
              key={c}
              size="sm"
              aria-pressed={category === c}
              variant={category === c ? "primary" : "secondary"}
              onClick={() => choose(c)}
            >
              {c || t.all}
            </AtlasButton>
          ))}
        </div> : null}
        {searchable ? <label className={s.search}>
          <Search size={19} aria-hidden="true" />
          <input
            type="search"
            value={q}
            aria-label={t.search}
            placeholder={t.search}
            onChange={(e) => query(e.target.value)}
          />
        </label> : null}
      </div> : null}
      {shown.length === 0 && (
        <p className={s.empty} role="status">
          {t.none}{" "}
          <AtlasButton
            size="sm"
            onClick={() => {
              query("");
              choose("");
            }}
          >
            {t.reset}
          </AtlasButton>
        </p>
      )}
      <AtlasFillGrid as="ul" min={300} max={3} className={s.cards}>
        {shown.map((post, i) => (
          <AtlasArticleCard
            locale={lang}
            key={post.slug}
            headingLevel={2}
            priority={i === 0}
            imageSrc={post.cover || "/assets/wow/loading/archive.webp"}
            href={p(lang, "/articles/" + post.slug)}
            title={post.title}
            excerpt={post.summary}
            kicker={post.category || undefined}
            authors={[{ name: post.author }]}
            published={post.published}
            readingMinutes={minutes(post.count)}
          />
        ))}
      </AtlasFillGrid>
    </div>
  );
}

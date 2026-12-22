import "server-only";
import { origin } from "./access";
import type { Article } from "./model";
import { openArticles, published } from "./storage";
import type { Lang } from "@/lib/i18n-paths";

/** Published articles of both languages; none where the section is closed (access.ts requireArticles). */
export function publishedArticles(): Record<Lang, Article[]> {
  if (process.env.SITE_PUBLIC_ORIGIN !== origin || !process.env.ARTICLE_DIR) return { en: [], ru: [] };
  const db = openArticles(process.env.ARTICLE_DIR);
  try {
    return { en: published(db, "en"), ru: published(db, "ru") };
  } finally {
    db.close();
  }
}

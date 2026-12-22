import { publishedArticles } from "@/lib/articles/seo";
import { siteOrigin, xmlEscape, xmlResponse } from "@/lib/sitemap";
import { URLSET_CLOSE, URLSET_OPEN } from "@/lib/library/recordSitemap";

export const dynamic = "force-dynamic";

/** The article list of every language that has articles, and the articles themselves with their last edit. */
export function GET() {
  const all = publishedArticles();
  const url = (path: string, languages: { lang: string; path: string }[], modified?: string) => {
    const twins = [...languages, { lang: "x-default", path: (languages.find((entry) => entry.lang === "en") ?? languages[0]).path }]
      .map((entry) => `<xhtml:link rel="alternate" hreflang="${entry.lang}" href="${xmlEscape(siteOrigin + entry.path)}"/>`).join("");
    return `<url><loc>${xmlEscape(siteOrigin + path)}</loc>${modified ? `<lastmod>${modified.slice(0, 10)}</lastmod>` : ""}${twins}</url>`;
  };
  const pathOf = (lang: "en" | "ru", slug?: string) => `${lang === "ru" ? "/ru" : ""}/articles${slug ? `/${encodeURIComponent(slug)}` : ""}`;
  const languages = (["en", "ru"] as const).filter((lang) => all[lang].length);
  return xmlResponse(URLSET_OPEN + languages.flatMap((lang) => [
    url(pathOf(lang), languages.map((entry) => ({ lang: entry, path: pathOf(entry) })), all[lang].map((article) => article.modified).sort().at(-1)),
    ...all[lang].map((article) => url(pathOf(lang, article.slug),
      languages.filter((entry) => entry === lang || all[entry].some((twin) => twin.slug === article.slug)).map((entry) => ({ lang: entry, path: pathOf(entry, article.slug) })), article.modified)),
  ]).join("") + URLSET_CLOSE);
}

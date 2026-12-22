// Generated from app/(site)/wow/forever/professions/[slug]/page.tsx by npm run routes:mirror — edit the English page.
import type { Metadata } from "next";
import { ProfessionPage } from "@/components/wow/forever/professions/ProfessionPages";
import { summaries } from "@/components/wow/forever/professions/copy";
import { professionBySlug, type RecipeFilters } from "@/lib/forever/guides/professions";
import { familyWords } from "@/lib/seo/pageWords";
import { pageMetadata } from "@/lib/seo/pages";

const lang = "ru";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profession = professionBySlug((await params).slug);
  if (!profession) return {};
  return pageMetadata(lang, `/wow/forever/professions/${profession.slug}`,
    familyWords.foreverProfession(lang, profession.name[lang], profession.recipes.length, summaries[profession.slug]?.[lang] ?? ""));
}

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const filters: RecipeFilters = {};
  for (const key of ["q", "source", "skill", "camp", "page", "fresh"] as const) if (typeof query[key] === "string") filters[key] = query[key];
  return <ProfessionPage lang={lang} slug={slug} filters={filters} />;
}

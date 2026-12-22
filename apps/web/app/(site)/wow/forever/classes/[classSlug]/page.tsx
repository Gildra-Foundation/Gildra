// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForeverClassPage } from "@/components/wow/forever/classes/ForeverClassesPage";
import { readChangeQuery } from "@/components/wow/forever/classes/query";
import { foreverClass, foreverClasses } from "@/lib/data/wow/foreverClasses";
import { familyWords } from "@/lib/seo/pageWords";
import { pageMetadata } from "@/lib/seo/pages";

const lang = "en";
type Props = { params: Promise<{ classSlug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export function generateStaticParams() { return foreverClasses.map(c => ({ classSlug: c.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = foreverClass((await params).classSlug);
  if (!c) notFound();
  return pageMetadata(lang, `/wow/forever/classes/${c.slug}`, familyWords.foreverClass(lang, c.name[lang], c.description[lang]));
}
export default async function Page({ params, searchParams }: Props) {
  const c = foreverClass((await params).classSlug);
  if (!c) notFound();
  return <ForeverClassPage lang={lang} c={c} query={readChangeQuery(await searchParams)} />;
}

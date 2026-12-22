// Generated from app/(site)/wow/forever/talent-calc/[classSlug]/page.tsx by npm run routes:mirror — edit the English page.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForeverTalentsClass } from "@/components/wow/forever/talents/ForeverTalentsPage";
import { foreverTalents, talentClass } from "@/lib/forever/talents/data";
import { familyWords } from "@/lib/seo/pageWords";
import { pageMetadata } from "@/lib/seo/pages";

const lang = "ru";
export const dynamicParams = false;
export function generateStaticParams() { return foreverTalents.classes.map(cls => ({ classSlug: cls.slug })); }
type Props = { params: Promise<{ classSlug: string }>; searchParams: Promise<{ build?: string | string[] }> };
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const cls = talentClass((await params).classSlug);
  if (!cls) notFound();
  // A shared build is a view of the calculator, not a page of its own.
  const shared = (await searchParams).build !== undefined;
  return pageMetadata(lang, `/wow/forever/talent-calc/${cls.slug}`, familyWords.foreverTalents(lang, cls.name[lang]), shared ? { robots: { index: false, follow: true } } : {});
}
export default async function Page({ params, searchParams }: Props) {
  const [{ classSlug }, { build }] = await Promise.all([params, searchParams]);
  return <ForeverTalentsClass lang={lang} slug={classSlug} token={build} />;
}

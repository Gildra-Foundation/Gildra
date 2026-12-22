// Generated from app/(site)/wow/lairs/[slug]/page.tsx by npm run routes:mirror — edit the English page.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LairBossGuide } from "@/components/wow/raid/lairs/LairBossGuide";
import { getMidnightLairEncounter, midnightLairEncounters } from "@/lib/data/wow";
import { getBoss } from "@/lib/lairs";
import { familyWords } from "@/lib/seo/pageWords";
import { pageMetadata } from "@/lib/seo/pages";

// Every valid slug is prerendered; anything else is a real 404, not a 200 page that says 404.
export const dynamicParams = false;

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return midnightLairEncounters.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const encounter = getMidnightLairEncounter((await params).slug);
  const boss = encounter && getBoss(encounter.slug, "ru");
  return boss ? pageMetadata("ru", `/wow/lairs/${boss.slug}`, familyWords.lair("ru", boss.name, encounter.kind === "world-boss")) : {};
}

export default async function BossPage({ params }: PageProps) {
  const encounter = getMidnightLairEncounter((await params).slug);
  if (!encounter) notFound();
  const boss = getBoss(encounter.slug, "ru");
  if (!boss) notFound();
  const index = midnightLairEncounters.findIndex((entry) => entry.slug === encounter.slug);
  const nextBoss = getBoss(midnightLairEncounters[(index + 1) % midnightLairEncounters.length].slug, "ru");
  if (!nextBoss) notFound();
  return <LairBossGuide boss={boss} nextBoss={nextBoss} locale="ru" />;
}

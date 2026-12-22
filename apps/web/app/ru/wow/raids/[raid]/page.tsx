// Generated from app/(site)/wow/raids/[raid]/page.tsx by npm run routes:mirror — edit the English page.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RaidOverview } from "@/components/wow/raid/RaidOverview";
import { getMidnightRaid, raidRouteSlugs } from "@/lib/data/wow/raid/midnightRaidData";
import { pageWords, type WordedPath } from "@/lib/seo/pageWords";
import { fixedPageMetadata } from "@/lib/seo/pages";

// Every valid slug is prerendered; anything else is a real 404, not a 200 page that says 404.
export const dynamicParams = false;

type PageProps = { params: Promise<{ raid: string }> };

export function generateStaticParams() {
  return raidRouteSlugs.map((raid) => ({ raid }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const path = `/wow/raids/${(await params).raid}`;
  return path in pageWords ? fixedPageMetadata("ru", path as WordedPath) : {};
}

export default async function RaidPage({ params }: PageProps) {
  const raid = getMidnightRaid((await params).raid);
  if (!raid || !raidRouteSlugs.includes(raid.slug)) notFound();
  return <RaidOverview raid={raid} locale="ru" />;
}

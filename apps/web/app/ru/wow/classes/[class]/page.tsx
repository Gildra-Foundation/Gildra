// Generated from app/(site)/wow/classes/[class]/page.tsx by npm run routes:mirror — edit the English page.
import { notFound } from "next/navigation";
import { ClassPage } from "@/components/wow/classes/ClassPage";
import { classMetadata } from "@/components/wow/classes/classMetadata";
import { getMidnightClass } from "@/lib/data/wow";

// Rendered on the first visit, then again at most every 5 minutes: the build has no API, and a page
// prerendered there would stand without tiers, builds and scores after every release.
export const dynamic = "force-static";
export const revalidate = 300;

type Props = { params: Promise<{ class: string }> };

export async function generateMetadata({ params }: Props) {
  return classMetadata("ru", (await params).class);
}

export default async function Page({ params }: Props) {
  const entry = getMidnightClass((await params).class);
  if (!entry) notFound();
  return <ClassPage locale="ru" classSlug={entry.slug} />;
}

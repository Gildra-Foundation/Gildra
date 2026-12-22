// Generated from app/(site)/wow/classes/[class]/[spec]/page.tsx by npm run routes:mirror — edit the English page.
import { notFound } from "next/navigation";
import { SpecPage } from "@/components/wow/classes/SpecPage";
import { specMetadata } from "@/components/wow/classes/classMetadata";
import { getMidnightClassSpec } from "@/lib/data/wow";

// Rendered on the first visit, then again at most every 5 minutes: the build has no API, and a page
// prerendered there would stand without tiers, builds and scores after every release.
export const dynamic = "force-static";
export const revalidate = 300;

type Props = { params: Promise<{ class: string; spec: string }> };

export async function generateMetadata({ params }: Props) {
  const values = await params;
  return specMetadata("ru", values.class, values.spec);
}

export default async function Page({ params }: Props) {
  const values = await params;
  const spec = getMidnightClassSpec(values.class, values.spec);
  if (!spec) notFound();
  return <SpecPage locale="ru" spec={spec} />;
}

// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { TierListsPage } from "@/components/wow/forever/tierLists/TierListsPage";
import { fixedPageMetadata } from "@/lib/seo/pages";

export const metadata = fixedPageMetadata("en", "/wow/forever/tier-lists");
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  return <TierListsPage lang="en" mode={typeof query.mode === "string" ? query.mode : undefined} classSlug={typeof query.class === "string" ? query.class : undefined} />;
}

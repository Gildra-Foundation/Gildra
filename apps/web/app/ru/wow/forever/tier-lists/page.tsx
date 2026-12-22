// Generated from app/(site)/wow/forever/tier-lists/page.tsx by npm run routes:mirror — edit the English page.
import { TierListsPage } from "@/components/wow/forever/tierLists/TierListsPage";
import { fixedPageMetadata } from "@/lib/seo/pages";

export const metadata = fixedPageMetadata("ru", "/wow/forever/tier-lists");
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  return <TierListsPage lang="ru" mode={typeof query.mode === "string" ? query.mode : undefined} classSlug={typeof query.class === "string" ? query.class : undefined} />;
}

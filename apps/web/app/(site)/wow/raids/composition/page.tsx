// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { RaidCompositionPage } from "@/components/wow/raidComposition/RaidCompositionPage";
import { fixedPageMetadata } from "@/lib/seo/pages";

export const metadata = fixedPageMetadata("en", "/wow/raids/composition");

export default function Page() {
  return <RaidCompositionPage lang="en" />;
}

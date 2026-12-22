// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { VenomousGuidePage } from "@/components/wow/raid/VenomousGuidePage";
import { fixedPageMetadata } from "@/lib/seo/pages";

export const metadata = fixedPageMetadata("en", "/wow/raids/venomous-abyss");

export default function Page() {
  return <VenomousGuidePage locale="en" />;
}

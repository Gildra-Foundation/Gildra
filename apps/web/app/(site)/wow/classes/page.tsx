// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { ClassCatalogPage } from "@/components/wow/classes/ClassCatalogPage";
import { sectionMetadata } from "@/lib/routes/metadata";

// Built without the API, so the first copy has no tiers or scores: a minute later it is rendered again with them.
export const revalidate = 60;
export const metadata = sectionMetadata("classes", "en");

export default function Page() {
  return <ClassCatalogPage locale="en" />;
}

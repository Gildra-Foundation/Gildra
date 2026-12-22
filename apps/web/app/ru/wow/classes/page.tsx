// Generated from app/(site)/wow/classes/page.tsx by npm run routes:mirror — edit the English page.
import { ClassCatalogPage } from "@/components/wow/classes/ClassCatalogPage";
import { sectionMetadata } from "@/lib/routes/metadata";

// Built without the API, so the first copy has no tiers or scores: a minute later it is rendered again with them.
export const revalidate = 60;
export const metadata = sectionMetadata("classes", "ru");

export default function Page() {
  return <ClassCatalogPage locale="ru" />;
}

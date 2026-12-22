// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { ForeverClassesPage } from "@/components/wow/forever/classes/ForeverClassesPage";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = fixedPageMetadata("en", "/wow/forever/classes");
export default function Page() { return <><JsonLd data={hubListLd("en", "foreverClasses")} /><ForeverClassesPage lang="en" /></>; }

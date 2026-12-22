// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { ForeverInstances } from "@/components/wow/forever/ForeverInstances";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = fixedPageMetadata("en", "/wow/forever/raids");
export default function Page() { return <><JsonLd data={hubListLd("en", "foreverRaids")} /><ForeverInstances lang="en" kind="raids" /></>; }

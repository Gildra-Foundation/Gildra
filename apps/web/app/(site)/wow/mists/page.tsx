// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { MistsHome } from "@/components/wow/mists/MistsHome";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = fixedPageMetadata("en", "/wow/mists");
export default function Page() { return <><JsonLd data={hubListLd("en", "mists")} /><MistsHome lang="en" /></>; }

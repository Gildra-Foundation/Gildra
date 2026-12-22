// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { LairsHub } from "@/components/wow/raid/lairs/LairsHub";
import { sectionMetadata } from "@/lib/routes/metadata";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = sectionMetadata("lairs", "en");
export default function LairsPage() { return <><JsonLd data={hubListLd("en", "lairs")} /><LairsHub locale="en" /></>; }

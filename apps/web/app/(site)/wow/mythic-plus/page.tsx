// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { MythicAtlasPage } from "@/components/wow/mythic/MythicAtlasPage";
import { sectionMetadata } from "@/lib/routes/metadata";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = sectionMetadata("mythicPlus", "en");
export default function Page() { return <><JsonLd data={hubListLd("en", "mythicPlus")} /><MythicAtlasPage locale="en" /></>; }

// Generated from app/(site)/wow/mythic-plus/page.tsx by npm run routes:mirror — edit the English page.
import { MythicAtlasPage } from "@/components/wow/mythic/MythicAtlasPage";
import { sectionMetadata } from "@/lib/routes/metadata";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = sectionMetadata("mythicPlus", "ru");
export default function Page() { return <><JsonLd data={hubListLd("ru", "mythicPlus")} /><MythicAtlasPage locale="ru" /></>; }

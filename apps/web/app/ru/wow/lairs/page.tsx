// Generated from app/(site)/wow/lairs/page.tsx by npm run routes:mirror — edit the English page.
import { LairsHub } from "@/components/wow/raid/lairs/LairsHub";
import { sectionMetadata } from "@/lib/routes/metadata";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = sectionMetadata("lairs", "ru");
export default function LairsPage() { return <><JsonLd data={hubListLd("ru", "lairs")} /><LairsHub locale="ru" /></>; }

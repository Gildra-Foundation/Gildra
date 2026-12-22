// Generated from app/(site)/wow/raids/page.tsx by npm run routes:mirror — edit the English page.
import { RaidAtlasPage } from "@/components/wow/raid/RaidAtlasPage";
import { sectionMetadata } from "@/lib/routes/metadata";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = sectionMetadata("raids", "ru");

export default function RaidsPage() {
  return <><JsonLd data={hubListLd("ru", "raids")} /><RaidAtlasPage locale="ru" /></>;
}

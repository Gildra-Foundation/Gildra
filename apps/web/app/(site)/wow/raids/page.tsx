// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { RaidAtlasPage } from "@/components/wow/raid/RaidAtlasPage";
import { sectionMetadata } from "@/lib/routes/metadata";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = sectionMetadata("raids", "en");

export default function RaidsPage() {
  return <><JsonLd data={hubListLd("en", "raids")} /><RaidAtlasPage locale="en" /></>;
}

// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { ProfessionsHome } from "@/components/wow/forever/professions/ProfessionPages";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = fixedPageMetadata("en", "/wow/forever/professions");
export default function Page() { return <><JsonLd data={hubListLd("en", "foreverProfessions")} /><ProfessionsHome lang="en" /></>; }

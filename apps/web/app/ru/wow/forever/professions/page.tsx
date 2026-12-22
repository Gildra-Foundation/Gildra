// Generated from app/(site)/wow/forever/professions/page.tsx by npm run routes:mirror — edit the English page.
import { ProfessionsHome } from "@/components/wow/forever/professions/ProfessionPages";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = fixedPageMetadata("ru", "/wow/forever/professions");
export default function Page() { return <><JsonLd data={hubListLd("ru", "foreverProfessions")} /><ProfessionsHome lang="ru" /></>; }

// Generated from app/(site)/wow/forever/classes/page.tsx by npm run routes:mirror — edit the English page.
import { ForeverClassesPage } from "@/components/wow/forever/classes/ForeverClassesPage";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = fixedPageMetadata("ru", "/wow/forever/classes");
export default function Page() { return <><JsonLd data={hubListLd("ru", "foreverClasses")} /><ForeverClassesPage lang="ru" /></>; }

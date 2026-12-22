// Generated from app/(site)/wow/mists/page.tsx by npm run routes:mirror — edit the English page.
import { MistsHome } from "@/components/wow/mists/MistsHome";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = fixedPageMetadata("ru", "/wow/mists");
export default function Page() { return <><JsonLd data={hubListLd("ru", "mists")} /><MistsHome lang="ru" /></>; }

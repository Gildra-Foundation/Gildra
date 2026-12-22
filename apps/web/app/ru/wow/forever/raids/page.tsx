// Generated from app/(site)/wow/forever/raids/page.tsx by npm run routes:mirror — edit the English page.
import { ForeverInstances } from "@/components/wow/forever/ForeverInstances";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

export const metadata = fixedPageMetadata("ru", "/wow/forever/raids");
export default function Page() { return <><JsonLd data={hubListLd("ru", "foreverRaids")} /><ForeverInstances lang="ru" kind="raids" /></>; }

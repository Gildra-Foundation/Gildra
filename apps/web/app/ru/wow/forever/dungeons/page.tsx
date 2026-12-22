// Generated from app/(site)/wow/forever/dungeons/page.tsx by npm run routes:mirror — edit the English page.
import type { Metadata } from "next";
import { ForeverInstances } from "@/components/wow/forever/ForeverInstances";
import { dungeonPreview } from "@/lib/seo/foreverDungeonMetadata";
import { pageWords } from "@/lib/seo/pageWords";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

const base = fixedPageMetadata("ru", "/wow/forever/dungeons");
const { title, description } = pageWords["/wow/forever/dungeons"]["ru"];
export const metadata: Metadata = { ...base, ...dungeonPreview("ru", title, description, String(base.alternates?.canonical)) };
export default function Page() { return <><JsonLd data={hubListLd("ru", "foreverDungeons")} /><ForeverInstances lang="ru" kind="dungeons" /></>; }

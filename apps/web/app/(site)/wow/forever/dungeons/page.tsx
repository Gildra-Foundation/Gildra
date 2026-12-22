// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import type { Metadata } from "next";
import { ForeverInstances } from "@/components/wow/forever/ForeverInstances";
import { dungeonPreview } from "@/lib/seo/foreverDungeonMetadata";
import { pageWords } from "@/lib/seo/pageWords";
import { fixedPageMetadata } from "@/lib/seo/pages";
import { hubListLd } from "@/lib/seo/hubLists";
import { JsonLd } from "@/lib/seo/jsonld";

const base = fixedPageMetadata("en", "/wow/forever/dungeons");
const { title, description } = pageWords["/wow/forever/dungeons"]["en"];
export const metadata: Metadata = { ...base, ...dungeonPreview("en", title, description, String(base.alternates?.canonical)) };
export default function Page() { return <><JsonLd data={hubListLd("en", "foreverDungeons")} /><ForeverInstances lang="en" kind="dungeons" /></>; }

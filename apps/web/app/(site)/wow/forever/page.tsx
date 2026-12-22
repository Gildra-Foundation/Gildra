// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { ForeverHome } from "@/components/wow/forever/ForeverHome";
import { p } from "@/lib/i18n-paths";
import { trail } from "@/lib/routes/registry";
import { breadcrumbListLd, JsonLd } from "@/lib/seo/jsonld";
import { fixedPageMetadata } from "@/lib/seo/pages";

export const dynamic = "force-dynamic";
export const metadata = fixedPageMetadata("en", "/wow/forever");
export default function Page() { return <><JsonLd data={breadcrumbListLd(trail("en", "wow", { label: "World of Warcraft: Forever" }), p("en", "/wow/forever"))} /><ForeverHome lang="en" /></>; }

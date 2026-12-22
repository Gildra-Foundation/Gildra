// Generated from app/(site)/wow/forever/page.tsx by npm run routes:mirror — edit the English page.
import { ForeverHome } from "@/components/wow/forever/ForeverHome";
import { p } from "@/lib/i18n-paths";
import { trail } from "@/lib/routes/registry";
import { breadcrumbListLd, JsonLd } from "@/lib/seo/jsonld";
import { fixedPageMetadata } from "@/lib/seo/pages";

export const dynamic = "force-dynamic";
export const metadata = fixedPageMetadata("ru", "/wow/forever");
export default function Page() { return <><JsonLd data={breadcrumbListLd(trail("ru", "wow", { label: "World of Warcraft: Forever" }), p("ru", "/wow/forever"))} /><ForeverHome lang="ru" /></>; }

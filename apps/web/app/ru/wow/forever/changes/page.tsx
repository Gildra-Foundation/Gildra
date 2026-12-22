// Generated from app/(site)/wow/forever/changes/page.tsx by npm run routes:mirror — edit the English page.
import { ForeverChangesPage } from "@/components/wow/forever/classes/ForeverClassesPage";
import { readChangeQuery } from "@/components/wow/forever/classes/query";
import { foreverClass, foreverClasses } from "@/lib/data/wow/foreverClasses";
import { fixedPageMetadata } from "@/lib/seo/pages";

export const metadata = fixedPageMetadata("ru", "/wow/forever/changes");
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const c = foreverClass(typeof params.class === "string" ? params.class : "") ?? foreverClasses[0];
  return <ForeverChangesPage lang="ru" c={c} query={readChangeQuery(params)} />;
}

// Generated from app/(site)/wow/forever/library/page.tsx by npm run routes:mirror — edit the English page.
import type { Metadata } from "next";
import { LibraryPage } from "@/components/wow/forever/library/LibraryPage";
import type { ForeverQuery } from "@/lib/forever/database/server";
import { listViewMetadata } from "@/lib/library/listView";
import { fixedPageMetadata } from "@/lib/seo/pages";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** A search or a filter is a view of the list: only the list itself is indexed. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return listViewMetadata(fixedPageMetadata("ru", "/wow/forever/library"), await searchParams);
}

export default async function Page({ searchParams }: Props) {
  const raw = await searchParams;
  const query: ForeverQuery = {};
  for (const key of ["type", "q", "page", "quality", "category", "minLevel", "maxLevel", "related", "edge"] as const) if (typeof raw[key] === "string") query[key] = raw[key];
  return <LibraryPage lang="ru" query={query} />;
}

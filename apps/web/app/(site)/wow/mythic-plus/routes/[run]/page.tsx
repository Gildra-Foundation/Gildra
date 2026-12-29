// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RunPage } from "@/components/wow/mythicCommunity/RunPage";
import { loadMythicPlusRun } from "@/lib/games/wow/mythicPlusRun";
import { runMetadata } from "@/lib/games/wow/mythicPlusRunMetadata";
import { parseRunsQuery, runsSearch } from "@/lib/games/wow/mythicPlusRunsTypes";
import { parseRunId } from "@/lib/games/wow/mythicPlusRunTypes";

type Props = { params: Promise<{ run: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseRunId((await params).run);
  return id ? runMetadata(id, "en") : {};
}
export default async function Page({ params, searchParams }: Props) {
  const id = parseRunId((await params).run);
  if (!id) notFound();
  const load = await loadMythicPlusRun(id);
  if (load.state === "missing") notFound();
  return <RunPage id={id} locale="en" load={load} search={runsSearch(parseRunsQuery(await searchParams))} />;
}

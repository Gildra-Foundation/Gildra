import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RotationLabRoute } from "@/components/platform/rotation/RotationLabRoute";
import { isHealerRotation } from "@/lib/platform/rotation/healerLogModel";
import { healerLogsOpen, loadHealerLogs } from "@/lib/platform/rotation/healerLogs";
import { rotationPageMetadata } from "@/lib/platform/rotation/pageMetadata";
import { getRotationPreset } from "@/lib/platform/rotation/repository";
import { getTalentSpecTheme } from "@/lib/talentSpecThemes";

export async function generateMetadata({ params }: { params: Promise<{ spec: string }> }): Promise<Metadata> {
  const theme = getTalentSpecTheme((await params).spec);
  return theme ? rotationPageMetadata(theme, "ru", isHealerRotation(theme.slug) ? healerLogsOpen(theme.slug) : undefined) : {};
}

export default async function Page({ params, searchParams }: { params: Promise<{ spec: string }>; searchParams: Promise<{ character?: string; mode?: string }> }) {
  const { spec } = await params;
  const query = await searchParams;
  const theme = getTalentSpecTheme(spec);
  if (!theme) notFound();
  if (isHealerRotation(spec)) return <RotationLabRoute locale="ru" theme={theme} healerLogs={loadHealerLogs(spec)} />;
  return <RotationLabRoute locale="ru" theme={theme} preset={getRotationPreset(spec, "ru")} characterSlug={query.character?.slice(0, 240)} dataMode={query.mode === "fixture" && process.env.NODE_ENV !== "production" ? "fixture" : "battle-net"} />;
}

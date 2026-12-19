import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { auth, isBattleNetAuthConfigured } from "@/auth";
import { runtimeFlags } from "@/lib/flags";
import { CharacterAuditPage } from "@/components/wow/audit/CharacterAuditPage";
import { CharacterProfileFrame } from "@/components/wow/characters/CharacterProfileFrame";
import { CharacterProfileLoadError } from "@/components/wow/characters/CharacterProfileLoadError";
import { BattleNetCharacterDataError, characterSlug, getBattleNetCharacterDetails } from "@/lib/wow/battleNetCharacterDetails";
import { BattleNetProfileError, getBattleNetCharacters, isBattleNetRegion } from "@/lib/wow/battleNetCharacters";
import { toCharacterAuditSnapshot } from "@/lib/wow/battleNetAuditSnapshot";
import { getMidnightTalentData } from "@/lib/talentCalculatorData";
import { getCharacterRotationPreset } from "@/lib/platform/rotation/repository";
import { characterProfileFingerprint } from "@/lib/wow/characterProfileFingerprint";

export const dynamic = "force-dynamic";
// A visitor's own character or a shared link: never indexed.
export const metadata: Metadata = { robots: { index: false, follow: true } };
type PageProps = { params: Promise<{ slug: string }> };

export default async function CharacterPage({ params }: PageProps) {
  const session = isBattleNetAuthConfigured ? await auth() : null;
  if (!session?.battleNetAccessToken) redirect("/ru/login");
  const rawSlug = (await params).slug;
  const requested = decodeURIComponent(rawSlug).toLowerCase();
  const requestedRegion = requested.split("--", 1)[0];
  let characters;
  try { characters = await getBattleNetCharacters(session.battleNetAccessToken, "ru", isBattleNetRegion(requestedRegion) ? requestedRegion : undefined); }
  catch (error) {
    const code = error instanceof BattleNetProfileError ? error.status === 401 ? "expired" : error.status === 403 ? "forbidden" : error.status === 429 ? "rate_limited" : "unavailable" : "unavailable";
    return <CharacterProfileLoadError locale="ru" code={code} retryHref={`/ru/wow/characters/${rawSlug}`} />;
  }
  const character = characters.find((item) => decodeURIComponent(characterSlug(item)).toLowerCase() === requested);
  if (!character) notFound();
  let details;
  try { details = await getBattleNetCharacterDetails(session.battleNetAccessToken, character, "ru"); }
  catch (error) {
    const code = error instanceof BattleNetCharacterDataError ? error.code === "expired" ? "expired" : error.code === "forbidden" ? "forbidden" : error.code === "rate_limited" ? "rate_limited" : error.code === "incomplete" ? "incomplete" : "unavailable" : "unavailable";
    return <CharacterProfileLoadError locale="ru" code={code} retryHref={`/ru/wow/characters/${rawSlug}`} />;
  }
  const snapshot = toCharacterAuditSnapshot(details, "ru");
  const [talentData, rotationPreset] = await Promise.all([
    getMidnightTalentData(snapshot.specialization.slug, snapshot.activeHeroTalentTreeId, "ru").catch(() => null),
    getCharacterRotationPreset(snapshot.specialization.slug, "ru").catch(() => null),
  ]);
  return <CharacterProfileFrame arcana locale="ru"><CharacterAuditPage classId={character.playableClass.id} upgradesEnabled={runtimeFlags().characterUpgrades} initialSnapshot={snapshot} initialFingerprint={characterProfileFingerprint(snapshot)} localePrefix="/ru" dataMode="battle-net" talentData={talentData} rotationPreset={rotationPreset} /></CharacterProfileFrame>;
}

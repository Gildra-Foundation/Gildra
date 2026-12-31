import { classTrees, foreverClasses } from "@/lib/data/wow/foreverRoster";
import type { Lang } from "@/lib/i18n-paths";

export function guideProfile(params: Pick<URLSearchParams, "get">, lang: Lang) {
  const player = foreverClasses.find(row => row.slug === params.get("player"));
  if (!player || !params.get("dungeon")) return;
  const spec = classTrees[player.slug].find(row => row.slug === params.get("spec"));
  return {
    player: player.slug,
    spec: spec?.slug,
    label: [player.name[lang], spec?.name[lang]].filter(Boolean).join(" · "),
  };
}

export function guideDemo(guide: NonNullable<ReturnType<typeof guideProfile>>, profiles: readonly {id:string}[]) {
  const prefix = guide.player + "-";
  return profiles.find(({id}) => guide.spec ? id === prefix + guide.spec : id.startsWith(prefix))?.id ?? "";
}

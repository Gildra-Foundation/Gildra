"use client";
import { Star } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import type { Lang } from "@/lib/i18n-paths";
import { dungeonText } from "../../shared/dungeons/dungeonCopy";
import { useDungeonStars } from "../../shared/dungeons/useDungeonSave";
import { updateGuide, useGuideQuery } from "../guideQuery";
import { instanceCopy } from "../instanceCopy";
import { foreverRaids } from "../instanceData";
import { instanceName } from "../instanceLocalization";
import css from "../catalog.module.css";
import { accessCopy } from "./accessCopy";
import { RaidListCard } from "./RaidCards";
import s from "./catalog.module.css";

const raids = [...foreverRaids].sort((a, b) => b.bosses - a.bosses);

/** The list of raids with the reader's favourites; with none marked there is nothing to choose from. */
export function FavoriteRaidCards({ lang }: { lang: Lang }) {
  const [stars, toggle] = useDungeonStars("forever:raids");
  const only = useGuideQuery().get("favorites") === "1" && !!stars.length;
  const c = accessCopy[lang];
  return <>
    {!!stars.length && <div className={s.choices}>
      <AtlasButton size="sm" aria-pressed={!only} onClick={() => updateGuide({ favorites: "" })}>{c.all}</AtlasButton>
      <AtlasButton size="sm" aria-pressed={only} onClick={() => updateGuide({ favorites: "1" })}>{c.favorites} · {stars.length}</AtlasButton>
    </div>}
    <AtlasFillGrid as="ul" min={480} max={2} label={instanceCopy[lang].raids}>
      {raids.filter(raid => !only || stars.includes(raid.id)).map((raid, index) => <RaidListCard key={raid.id} raid={raid} lang={lang} priority={!index}
        corner={<button type="button" className={css.star} aria-pressed={stars.includes(raid.id)} onClick={() => toggle(raid.id)}
          aria-label={dungeonText(lang === "ru").favorite + instanceName(raid.name, lang)}><Star size={18} fill={stars.includes(raid.id) ? "currentColor" : "none"} /></button>} />)}
    </AtlasFillGrid>
  </>;
}

"use client";
import { visualCopy } from "./visualCopy";
import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { UserRound } from "lucide-react";
import { classIcon } from "@/lib/games/wow/assets";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { classColors } from "@/lib/atlas/dataPalette";
import type { Hero } from "@/lib/arcana/model";
import styles from "./dashboard.module.css";

export { SectionIcon } from "./SectionIcon";

const otherClasses: Record<number, { icon: string; slug: keyof typeof classColors }> = {
  6: {icon:"dk",slug:"death-knight"}, 10:{icon:"monk",slug:"monk"},
  12:{icon:"dh",slug:"demon-hunter"}, 13:{icon:"evoker",slug:"evoker"}
};

export function HeroPortrait({hero,ru,size=48,linked}:{hero:Hero;ru:boolean;size?:number;linked?:boolean}) {
  const cls = foreverClasses.find(c => c.id===hero.classId || c.slug===hero.className);
  const info = cls ?? otherClasses[hero.classId ?? 0];
  const src = info && classIcon(info.icon);
  const color = info && classColors[info.slug];
  const name = cls?.name[ru?"ru":"en"] ?? hero.className;
  const level = hero.level ? (visualCopy[ru?"ru":"en"].level) + hero.level : "";
  const details = [name,level,hero.realm].filter(Boolean).join(" · ");
  return <AtlasTooltip focusable={!linked} content={<span className={styles.heroTip}>
    <strong>{hero.name}</strong><span>{details}</span>
  </span>}>
    <span role="img" aria-label={hero.name+" · "+details} className={styles.portrait}
      style={{width:size,height:size,color}}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local game class icons */}
      {src ? <img src={src} width={size} height={size} alt=""/> : <UserRound aria-hidden/>}
    </span>
  </AtlasTooltip>;
}

import Image from "next/image";
import { WOW_UI_TEXTURES } from "@/lib/games/wow/assets";
import type { Lang } from "@/lib/i18n-paths";
import type { RaidId } from "./raidInfo";
import { roles, composition } from "./composition";
import { compositionCopy } from "./compositionCopy";
import s from "./composition.module.css";

export function RaidComposition({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const c = compositionCopy[lang];
  return <div className={s.lineup}>
    <h3>{c.title}</h3>
    <dl>{roles.map(role => <div key={role}>
      <dt><Image src={WOW_UI_TEXTURES.roles[role]} width={28} height={28} unoptimized alt="" />{c[role]}</dt>
      <dd>{composition[slug][role]}</dd>
    </div>)}</dl>
    <p>{c[slug]}</p>
  </div>;
}

import { DamageIcon, HealerIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import type { Lang } from "@/lib/i18n-paths";
import { composition, roles } from "./composition";
import { compositionCopy } from "./compositionCopy";
import type { RaidId } from "./raidInfo";
import s from "./raid.module.css";

const icons = { tank: TankIcon, healer: HealerIcon, dps: DamageIcon };

export function RaidComposition({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const c = compositionCopy[lang];
  return <>
    <h3>{c.title}</h3>
    <dl className={s.lineup}>{roles.map(role => {
      const Icon = icons[role];
      return <div key={role}><dt><Icon size={18} />{c[role]}</dt><dd>{composition[slug][role]}</dd></div>;
    })}</dl>
    <p>{c[slug]}</p>
  </>;
}

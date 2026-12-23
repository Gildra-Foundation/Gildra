import Image from "next/image";
import { instanceArt } from "../instanceArt";
import Link from "next/link";
import { AtlasTable, type AtlasColumn } from "@gildra/atlas-ui/AtlasTable";
import { DamageIcon, HealerIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import { p, type Lang } from "@/lib/i18n-paths";
import { EntranceLink } from "../EntranceLink";
import { foreverRaids } from "../instanceData";
import { instanceCopy } from "../instanceCopy";
import { instanceName } from "../instanceLocalization";
import { accessCopy } from "./accessCopy";
import { catalogCopy } from "./catalogCopy";
import { composition, roles } from "./composition";
import { compositionCopy } from "./compositionCopy";
import { raidCopy } from "./raidCopy";
import { raidPath } from "./raidInfo";
import s from "./catalog.module.css";

const roleIcons = { tank: TankIcon, healer: HealerIcon, dps: DamageIcon };
type Raid = typeof foreverRaids[number];

/** The raids side by side: size, roles, what the entrance asks for. */
export function RaidComparison({ lang }: { lang: Lang }) {
  const c = catalogCopy[lang];
  const columns: AtlasColumn<Raid>[] = [
    { key: "raid", header: c.raid, rowHeader: true, cell: raid => {
      const art = instanceArt(raid.id);
      return <Link className={s.raid} href={p(lang, raidPath(raid.id))} prefetch={false}>
        {art && <Image src={art.src} alt="" width={32} height={32} style={{ objectPosition: art.position }} />}
        {instanceName(raid.name, lang)}
      </Link>;
    } },
    { key: "players", header: raidCopy[lang].players, numeric: true, cell: raid => raid.players },
    { key: "bosses", header: instanceCopy[lang].bosses, numeric: true, cell: raid => raid.bosses },
    ...roles.map((role): AtlasColumn<Raid> => {
      const Icon = roleIcons[role];
      const label = compositionCopy[lang][role];
      return { key: role, header: <span className={s.role}><Icon size={16} /><span className={s.roleName}>{label}</span></span>, label, numeric: true, cell: raid => composition[raid.id][role] };
    }),
    { key: "access", header: c.access, cell: raid => <span className={s.access}>{accessCopy[lang][raid.id].gate}</span> },
    { key: "entrance", header: raidCopy[lang].gate, cell: raid => <EntranceLink slug={raid.id} lang={lang} /> },
  ];
  return <AtlasTable columns={columns} rows={foreverRaids} rowKey={raid => raid.id} label={c.prepare} layout="rows" className={s.comparison} />;
}

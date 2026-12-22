import Image from "next/image";
import Link from "next/link";
import { DamageIcon, HealerIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import { AtlasSection } from "@/components/atlas";
import { loadMythicPlusMeta } from "@/lib/games/wow/mythicPlusMeta";
import { mythicPlusMetaView, metaRoles } from "@/lib/games/wow/mythicPlusMetaView";
import { midnightSpecializations } from "@/lib/data/wow/specializations";
import { wowHomeCopy } from "./wowHomeCopy";
import styles from "./wowHome.module.css";

const roleIcons = { tank: TankIcon, healer: HealerIcon, dps: DamageIcon } as const;
const LEADERS = 3;

/** The most played specs of the week's keys per role. Existing cached read; without data the block is absent. */
export async function HomeWeeklyMeta({ locale }: { locale: "en" | "ru" }) {
  const result = await loadMythicPlusMeta();
  const view = result.state === "ready" ? mythicPlusMetaView(result.meta.data) : null;
  if (!view || view.season.number !== 2) return null;
  const t = wowHomeCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const roles = metaRoles.map(role => ({
    role,
    specs: view.roles[role].slice(0, LEADERS).flatMap(spec => {
      const theme = midnightSpecializations.find(entry => entry.slug === spec.key.split(":").reverse().join("-"));
      return theme ? [{ theme, color: spec.color, presence: Math.round(spec.presence) }] : [];
    }),
  })).filter(entry => entry.specs.length);
  if (!roles.length) return null;
  return <AtlasSection id="weekly-meta" title={t.weeklyMeta} aside={<span>{t.presence}</span>}>
    <div className={styles.meta}>{roles.map(({ role, specs }) => {
      const Icon = roleIcons[role];
      return <section key={role} aria-labelledby={`meta-${role}`}>
        <h3 id={`meta-${role}`}><Icon size={16} />{t.roles[role]}</h3>
        <ol>{specs.map(({ theme, color, presence }) => <li key={theme.slug}><Link href={`${prefix}/wow/classes/${theme.classSlug}/${theme.slug}`} prefetch={false}>
          <Image src={theme.iconUrl} alt="" width={28} height={28} quality={50} />
          <span style={{ color }}>{locale === "ru" ? theme.specNameRu : theme.specName}</span>
          <small>{locale === "ru" ? theme.classNameRu : theme.className}</small>
          <b>{presence}%</b>
        </Link></li>)}</ol>
      </section>;
    })}</div>
  </AtlasSection>;
}

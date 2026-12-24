import Link from "next/link";
import type { Lang } from "@/lib/i18n-paths";
import { CastDuty } from "./CastIcons";
import { SpellIcon } from "./PictureIcons";
import type { Cast } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import styles from "./dungeonPage.module.css";

/** The abilities of a boss or an enemy: icon, name, whose move it is, what to do. */
export function CastList({ casts, locale }: { casts: Cast[]; locale: Lang }) {
  const copy = dungeonPageCopy[locale];
  return (
    <ul className={styles.casts}>
      {casts.map((cast) => (
        <li key={`${cast.id}-${cast.action}-${cast.role}`}>
          <SpellIcon src={cast.icon} />
          <div>
            <p className={styles.castName}>{cast.href ? <Link href={cast.href} prefetch={false}>{cast.name}</Link> : <b>{cast.name}</b>}<CastDuty action={cast.action} role={cast.role} copy={copy} /></p>
            <p>{cast.response}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

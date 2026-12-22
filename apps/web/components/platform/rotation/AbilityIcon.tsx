import type { RotationAbility } from "@/lib/platform/rotation/types";
import { ResilientImage } from "@/components/media/ResilientImage";
import styles from "./rotationLab.module.css";

/** Specialization and class portraits are identity art, never an ability's icon. */
const identityArt = /\/assets\/(?:specs|classes)\//;

export function hasAbilityArt(iconUrl: string | undefined): iconUrl is string {
  return Boolean(iconUrl) && !identityArt.test(iconUrl as string);
}

/** Up to two initials of the ability name ("Touch of the Magi" → T, M) for the neutral placeholder. */
function initials(name: string) {
  const words = name.match(/\p{L}[\p{L}\p{M}'’]*/gu) ?? [];
  const major = words.filter((word) => word[0] !== word[0].toLowerCase());
  const letters = (major.length ? major : words).slice(0, 2).map((word) => word[0].toUpperCase());
  return letters.length ? letters : ["?"];
}

/** Newer icons reach the open icon archive before Blizzard's own host. */
const secondSource = (url: string) => {
  const name = /\/icons\/56\/([^/]+\.jpg)$/.exec(url)?.[1];
  return name ? `https://wow.zamimg.com/images/wow/icons/large/${name}` : undefined;
};

export function AbilityIcon({ ability, size = "md" }: { ability: RotationAbility; size?: "sm" | "md" | "lg" }) {
  // No verified icon: a neutral monogram plate (design rule 7), not a repeated spec portrait.
  const [first, second] = initials(ability.name);
  const monogram = <span aria-hidden="true">{first}{second}</span>;
  if (!hasAbilityArt(ability.iconUrl)) return <span className={styles.abilityIcon} data-size={size} title={ability.name} data-icon-placeholder="">{monogram}</span>;
  const image = { alt: "", width: 56, height: 56, loading: "lazy" } as const;
  return (
    <span className={styles.abilityIcon} data-size={size} title={ability.name}>
      <ResilientImage {...image} src={ability.iconUrl} fallback={<ResilientImage {...image} src={secondSource(ability.iconUrl)} fallback={monogram} />} />
    </span>
  );
}

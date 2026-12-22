import { Suspense } from "react";
import Image from "next/image";
import { AtlasFrame, AtlasHero, AtlasNotice } from "@/components/atlas";
import { midnightSpecializations } from "@/lib/data/wow";
import type { RotationPreset } from "@/lib/platform/rotation/types";
import type { TalentSpecTheme } from "@/lib/talentSpecThemes";
import type { HealerLogs } from "@/lib/platform/rotation/healerLogs";
import { HealerRotation } from "./HealerRotation";
import { RotationLabPage } from "./RotationLabPage";
import { RotationSpecMenu } from "./RotationSpecMenu";
import { rotationLabCopy, type RotationLabLocale } from "./rotationLabCopy";
import styles from "./rotationLab.module.css";
import { trail } from "@/lib/routes/registry";

type Props = {
  locale: RotationLabLocale;
  theme: TalentSpecTheme;
} & ({
  preset: Promise<RotationPreset>;
  characterSlug?: string;
  dataMode: "fixture" | "battle-net";
  healerLogs?: undefined;
} | {
  /** A healer: the page is built from combat logs, the simulation has none of them. */
  healerLogs: Promise<HealerLogs | null>;
});
type LabProps = { locale: RotationLabLocale; preset: Promise<RotationPreset>; characterSlug?: string; dataMode: "fixture" | "battle-net" };

/**
 * /wow/rotation/[spec]: the hero renders at once from the spec theme; the lab
 * streams in when the SimulationCraft preset arrives.
 */
export function RotationLabRoute({ locale, theme, ...source }: Props) {
  const copy = rotationLabCopy[locale];
  const ru = locale === "ru";
  const prefix = ru ? "/ru" : "";
  const classSlug = midnightSpecializations.find((spec) => spec.slug === theme.slug)?.classSlug;
  const className = ru ? theme.classNameRu : theme.className;
  const specName = ru ? theme.specNameRu : theme.specName;
  return (
    <AtlasFrame lang={locale} scene="classes" dataAttributes={{ "data-rotation-route": theme.slug }}>
      <AtlasHero
        breadcrumbs={classSlug
          // Classes › class › specialization › rotation, as on the talent page of the spec.
          ? trail(locale, "classes", { label: className, href: `${prefix}/wow/classes/${classSlug}` }, { label: specName, href: `${prefix}/wow/classes/${classSlug}/${theme.slug}` }, { label: copy.crumb })
          : trail(locale, "classes", { label: copy.crumb })}
        breadcrumbsLabel={copy.breadcrumbsLabel}
        toolbar={<RotationSpecMenu activeSlug={theme.slug} lang={locale} copy={copy.specMenu} />}
        emblem={<Image src={theme.iconUrl} alt="" width={56} height={56} unoptimized priority />}
        title={copy.title(specName, className)}
      />
      <Suspense fallback={<div className={styles.loading} role="status" aria-busy="true"><AtlasNotice title={copy.loading} /></div>}>
        {source.healerLogs
          ? <HealerRotation locale={locale} logs={source.healerLogs} />
          : <RotationLabContent locale={locale} preset={source.preset} characterSlug={source.characterSlug} dataMode={source.dataMode} />}
      </Suspense>
    </AtlasFrame>
  );
}

async function RotationLabContent({ locale, preset, characterSlug, dataMode }: LabProps) {
  const resolved = await preset;
  return <RotationLabPage preset={resolved} lang={locale} characterSlug={characterSlug} dataMode={dataMode} />;
}

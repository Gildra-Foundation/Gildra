import "server-only";
import { AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import type { CharacterRunMetrics, CharacterRunScenario, CharacterRunKind } from "@/lib/wow/characterRunHistory";
import { talentSpecThemes } from "@/lib/talentSpecThemes";
import { characterWorkspaceCopy, workspaceLocale, workspaceNumber, workspaceScenario, workspaceRunLabel, type WorkspaceLocale } from "./characterWorkspaceCopy";
import styles from "./sharedCharacterRunPage.module.css";
import { apiInternalUrl } from "@/lib/env";

type PublicRun = {
  schemaVersion: number;
  kind: CharacterRunKind;
  specializationSlug: string;
  gameBuild: string;
  scenario: CharacterRunScenario;
  engine: string;
  metrics: CharacterRunMetrics;
  label: string;
  createdAt: string;
};

function number(value: number | undefined, locale: WorkspaceLocale) { return value === undefined ? "—" : workspaceNumber(locale, value); }

export async function SharedCharacterRunPage({ token, localePrefix }: { token: string; localePrefix: "" | "/ru" }) {
  const locale = workspaceLocale(localePrefix), t = characterWorkspaceCopy(locale);
  const valid = /^[A-Za-z0-9_-]{43}$/.test(token);
  let run: PublicRun | null = null;
  if (valid) {
    try {
      const base = apiInternalUrl();
      const response = await fetch(`${base}/v1/wow/shared/${token}`, { cache: "no-store" });
      if (response.ok) run = await response.json() as PublicRun;
    } catch { /* The unavailable state below intentionally reveals no lookup details. */ }
  }
  if (!run) return <AtlasFrame lang={locale}>
    <AtlasHero align="start" title={t("Ссылка недоступна")} lede={t("Она была отозвана владельцем, устарела или адрес неверен.")}
      actions={<AtlasLinkButton href={localePrefix || "/"}>{t("На главную World of Warcraft")}</AtlasLinkButton>} />
  </AtlasFrame>;
  const primary = run.metrics.dps ?? run.metrics.candidateDps ?? run.metrics.aoeDps;
  const theme = talentSpecThemes.find((entry) => entry.slug === run.specializationSlug);
  const specialization = theme ? locale === "ru" ? `${theme.classNameRu} · ${theme.specNameRu}` : `${theme.className} · ${theme.specName}` : run.specializationSlug;
  return <AtlasFrame lang={locale}>
    <AtlasHero align="start" title={workspaceRunLabel(locale, run)} lede={specialization} />
    <dl className={styles.facts}>
      <div><dt>DPS</dt><dd>{number(primary, locale)}{run.metrics.deltaPercent !== undefined ? <em data-sign={run.metrics.deltaPercent < 0 ? "down" : "up"}>{run.metrics.deltaPercent >= 0 ? "+" : ""}{workspaceNumber(locale, run.metrics.deltaPercent, 2)}%</em> : null}</dd></div>
      <div><dt>{t("Сценарий")}</dt><dd>{workspaceScenario(locale, run.scenario.id)}<small>{run.scenario.targets} {t("цел.")} · {run.scenario.durationSeconds} {t("сек.")}</small></dd></div>
      <div><dt>{t("Дата")}</dt><dd>{new Date(run.createdAt).toLocaleDateString(localePrefix === "/ru" ? "ru-RU" : "en-US")}</dd></div>
    </dl>
  </AtlasFrame>;
}

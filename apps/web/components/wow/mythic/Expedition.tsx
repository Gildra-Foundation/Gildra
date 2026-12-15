import { followGuideLink } from "./guideLink";
import { SeasonEntrance, SeasonStar } from "./SeasonEntrance";
import { translate, type Language } from "./guideCopy";
import type { DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { mythicHubThemes } from "./hub/mythicHubThemes";
import { pullWorkspaceCopy } from "./pullWorkspaceCopy";
import type { PullIntel } from "./mdtPullIntel";
import s from "./guide.module.css";

export function Expedition({
  locale,
  slug,
  name,
  intel,
  routeUrl,
  routeLabel,
}: {
  locale: Language;
  slug: DungeonSlug;
  name: string;
  intel: PullIntel[];
  routeUrl: string;
  routeLabel: string;
}) {
  const t = translate(locale),
    copy = pullWorkspaceCopy[locale];
  const calls = ["Кик", "Стоп", "Диспел", "Пурж"] as const;
  return (
    <>
      <nav className={s.bar} aria-label={name}>
        <SeasonStar slug={slug} locale={locale} name={name} />
        <SeasonEntrance slug={slug} locale={locale} name={name} />
        <a onClick={followGuideLink} href="#prepare">
          {t("Prepare", "Подготовка")}
        </a>
        <a onClick={followGuideLink} href="#map">
          {t("Map", "Карта")}
        </a>
        <a onClick={followGuideLink} href="#loot">
          {t("Loot", "Добыча")}
        </a>
      </nav>
      <details className={s.section} id="prepare">
        <summary>{t("Level 90 · 5 players", "Уровень 90 · 5 игроков")}</summary>
        <p>{mythicHubThemes[slug].description[locale]}</p>
        <p>
          {t(
            "One tank, one healer and three damage dealers. Repair, bring healing potions and food, then assign interrupts and dispels.",
            "Танк, лекарь и три бойца. Почините снаряжение, возьмите зелья лечения и еду, распределите прерывания и снятие эффектов.",
          )}
        </p>
        <a href={routeUrl} target="_blank" rel="noreferrer">
          {routeLabel}
        </a>
        <div className={s.grid}>
          {calls.map((action) => {
            const rows = new Map(
              intel
                .flatMap((x, i) => x.mechanics.filter((a) => a.action === action).map((a) => [a.name, i] as const))
                .reverse(),
            );
            return (
              rows.size > 0 && (
                <div key={action}>
                  <strong>{copy.action[action]}</strong>
                  {Array.from(rows, ([name, i]) => (
                    <p key={name}>
                      <a onClick={followGuideLink} href={"#pull-" + (i + 1)}>
                        #{i + 1} · {name}
                      </a>
                    </p>
                  ))}
                </div>
              )
            );
          })}
        </div>
      </details>
    </>
  );
}

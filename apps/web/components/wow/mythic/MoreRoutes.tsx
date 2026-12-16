import Link from "next/link";
import { ResilientImage } from "@/components/media/ResilientImage";
import type { DungeonSelectorOption, DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { dungeonBackdropSmall } from "@/lib/wow/dungeonArtDirection";
import { sourceName } from "@/lib/wow/wowNameTable";
import { useRouteNames } from "./routeNames";
import { useRunBook } from "../shared/dungeons/useDungeonSave";
import { translate, bookKey, type Language } from "./guideCopy";
import gates from "@/lib/data/wow/mythicEntrances";
import s from "./guide.module.css";
const season = Object.keys(gates).map((x) => ({ slug: bookKey(x) }));
export function MoreRoutes({
  options,
  slug,
  locale,
}: {
  options: DungeonSelectorOption[];
  slug: DungeonSlug;
  locale: Language;
}) {
  const names = useRouteNames(),
    runs = useRunBook(season),
    t = translate(locale),
    hub = t("", "/ru") + "/wow/mythic-plus";
  const order = (x: DungeonSelectorOption) => {
    const run = runs[bookKey(x.slug)];
    return run?.finished ? 2 : run?.started ? 0 : 1;
  };
  const i = options.findIndex((x) => x.slug === slug);
  const others = [...options.slice(i + 1), ...options.slice(0, i)].sort((a, b) => order(a) - order(b)).slice(0, 3);
  return (
    <section className={s.section}>
      <div className={s.bar}>
        <h2>{t("Where to go next", "Куда дальше")}</h2>
        <Link href={hub + "#dungeons"}>{t("All dungeons", "Все подземелья")}</Link>
      </div>
      <div className={s.grid}>
        {others.map((x) => (
          <Link className={s.row} key={x.slug} href={hub + "/midnight-season-2/" + x.slug} prefetch={false}>
            <ResilientImage src={dungeonBackdropSmall(x.slug)} alt="" width={84} height={63} loading="lazy" />
            <div>
              <strong>{sourceName(names, x.name, locale, x.nameRu)}</strong>
              <small>
                {gates[x.slug].zone[locale]} · {Math.floor(x.timerSeconds / 60)} {t("min", "мин")}{" "}
                {order(x) === 0 ? t(" · In progress", " · Начато") : order(x) === 2 ? " ✓" : ""}
              </small>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

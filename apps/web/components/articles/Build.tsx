"use client";
import { useEffect, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasDisclosure } from "@gildra/atlas-ui/AtlasDisclosure";
import { copyText } from "@gildra/atlas-ui/clipboard";
import { loadoutSpecId } from "@/lib/talentPopularBuilds";
import { getTalentSpecThemeById } from "@/lib/talentSpecThemes";
import { decodeWoWTalentLoadout } from "@/lib/wowTalentLoadout";
import type {
  TalentCalculatorData,
  TalentKind,
} from "@/lib/talentCalculatorData";
import { p, type Lang } from "@/lib/i18n-paths";
import s from "./blocks.module.css";

export function buildTheme(code: string) {
  return /^[a-zA-Z0-9+/_=-]{30,700}$/.test(code)
    ? getTalentSpecThemeById(loadoutSpecId(code) ?? 0)
    : undefined;
}
export function buildLink(lang: Lang, code: string) {
  const theme = buildTheme(code);
  return theme
    ? p(lang, "/talents/" + theme.slug) + "?import=" + encodeURIComponent(code)
    : "";
}
export async function inspectBuild(
  code: string,
  lang: Lang,
  signal: AbortSignal,
) {
  const theme = buildTheme(code);
  if (!theme) throw Error();
  async function tree(hero: number) {
    const res = await fetch(
      "/api/wow/shared-talent-tree?lang=" +
        lang +
        "&spec=" +
        theme!.specId +
        "&hero=" +
        hero,
      { signal },
    );
    if (!res.ok) throw Error();
    const data = (await res.json()) as TalentCalculatorData;
    const chosen = decodeWoWTalentLoadout(data, code);
    if (!chosen || chosen.truncated || !chosen.ranks.size) throw Error();
    return { data, chosen };
  }
  const first = await tree(theme.heroPaths[0].id);
  const hero = first.data.heroPaths?.find(
    (path) => path.entryIndex === first.chosen.heroEntryIndex,
  );
  return hero && hero.id !== first.data.heroSubtreeId ? tree(hero.id) : first;
}
export function Build({ lang, code }: { lang: Lang; code: string }) {
  const ru = lang === "ru",
    theme = buildTheme(code);
  const [result, set] = useState<Awaited<ReturnType<typeof inspectBuild>>>();
  const [failed, fail] = useState(false);
  const [part, choose] = useState<TalentKind>("spec");
  const [selected, select] = useState("");
  const [status, say] = useState("");
  useEffect(() => {
    const c = new AbortController();
    inspectBuild(code, lang, c.signal)
      .then(set)
      .catch(() => {
        if (!c.signal.aborted) fail(true);
      });
    return () => c.abort();
  }, [code, lang]);
  if (!theme)
    return <p>{ru ? "Проверьте код билда" : "Check the build code"}</p>;
  const kinds = ["class", "spec", "hero"] as const;
  const { data, chosen } = result ?? {};
  const names = {
    class: ru ? theme.classNameRu : theme.className,
    spec: ru ? theme.specNameRu : theme.specName,
    hero: data?.heroName || "",
  };
  const nodes =
    data?.trees[part].nodes.flatMap((node) => {
      const rank = chosen?.ranks.get(node.id);
      const talent =
        node.choices.find(
          (c) => c.externalId === chosen?.choices.get(node.id),
        ) ?? node.choices[0];
      return rank && talent ? [{ id: node.id, rank, talent }] : [];
    }) ?? [];
  const current = nodes.find((n) => n.id === selected) ?? nodes[0];
  return (
    <section
      className={s.block}
      aria-label={ru ? "Билд талантов" : "Talent build"}
    >
      <div className={s.row}>
        <img className={s.icon} src={theme.iconUrl} alt="" />
        <strong>
          {names.class} · {names.spec}
        </strong>
        <a href={buildLink(lang, code)}>
          {ru ? "Открыть в калькуляторе" : "Open calculator"}
        </a>
      </div>
      {result ? (
        <>
          <div className={s.row}>
            {kinds.map((k) => (
              <AtlasButton
                key={k}
                size="sm"
                aria-pressed={k === part}
                onClick={() => {
                  choose(k);
                  select("");
                }}
              >
                {names[k]} ·{" "}
                {result.data.trees[k].nodes.reduce(
                  (sum, n) =>
                    sum +
                    (n.freeNode ? 0 : (result.chosen.ranks.get(n.id) ?? 0)),
                  0,
                )}
              </AtlasButton>
            ))}
          </div>
          <div className={s.nodes}>
            {nodes.map(({ id, talent, rank }) => (
              <button
                type="button"
                key={id}
                title={talent.name}
                aria-label={talent.name + " × " + rank}
                aria-pressed={current?.id === id}
                onClick={() => select(id)}
              >
                {talent.iconUrl ? (
                  <img alt="" src={talent.iconUrl} loading="lazy" />
                ) : (
                  talent.name.slice(0, 1)
                )}
              </button>
            ))}
          </div>
          {current && (
            <div aria-live="polite">
              <strong>
                {current.talent.name} × {current.rank}
              </strong>
              <div>{current.talent.description}</div>
            </div>
          )}
        </>
      ) : (
        <span role="status">
          {failed
            ? ru
              ? "Не удалось прочитать дерево. Код доступен ниже."
              : "Tree unavailable. The code is below."
            : ru
              ? "Загрузка талантов…"
              : "Loading talents…"}
        </span>
      )}
      <div className={s.row}>
        <AtlasButton
          size="sm"
          onClick={async () => {
            try {
              await copyText(code);
              say(ru ? "Скопировано" : "Copied");
            } catch {
              say(ru ? "Выделите код вручную" : "Select the code manually");
            }
          }}
        >
          {ru ? "Скопировать код" : "Copy code"}
        </AtlasButton>
        <span role="status">{status}</span>
      </div>
      <AtlasDisclosure summary={ru ? "Код импорта" : "Import string"}>
        <code>{code}</code>
      </AtlasDisclosure>
    </section>
  );
}

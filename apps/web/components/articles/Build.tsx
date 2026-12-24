"use client";
import { useEffect, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasDisclosure } from "@gildra/atlas-ui/AtlasDisclosure";
import { copyText } from "@gildra/atlas-ui/clipboard";
import { requestJson } from "@/lib/client/request";
import { loadoutSpecId } from "@/lib/talentPopularBuilds";
import { getTalentSpecThemeById } from "@/lib/talentSpecThemes";
import { decodeWoWTalentLoadout } from "@/lib/wowTalentLoadout";
import type {
  TalentCalculatorData,
  TalentKind,
} from "@/lib/talentCalculatorData";
import { p, type Lang } from "@/lib/i18n-paths";
import { blocksCopy } from "./blocksCopy";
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
async function inspectBuild(
  code: string,
  lang: Lang,
  signal: AbortSignal,
) {
  const theme = buildTheme(code);
  if (!theme) throw Error();
  async function tree(hero: number) {
    const data = await requestJson<TalentCalculatorData>(
      "/api/wow/shared-talent-tree?lang=" +
        lang +
        "&spec=" +
        theme!.specId +
        "&hero=" +
        hero,
      { signal, timeoutMs: 45_000 },
    );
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
type Inspected = Awaited<ReturnType<typeof inspectBuild>>;
/** The talents behind a build code; an empty code asks for nothing. */
export function useBuild(code: string, lang: Lang) {
  const key = lang + code;
  const [answer, set] = useState<{ key: string; result?: Inspected }>();
  useEffect(() => {
    if (!code) return;
    const c = new AbortController();
    const settle = (result?: Inspected) => {
      if (!c.signal.aborted) set({ key, result });
    };
    inspectBuild(code, lang, c.signal).then(settle, () => settle());
    return () => c.abort();
  }, [code, lang, key]);
  const current = answer?.key === key ? answer : undefined;
  return { result: current?.result, failed: !!current && !current.result };
}
export function Build({ lang, code }: { lang: Lang; code: string }) {
  const ru = lang === "ru",
    copy = blocksCopy[lang],
    theme = buildTheme(code);
  const { result, failed } = useBuild(code, lang);
  const [part, choose] = useState<TalentKind>("spec");
  const [selected, select] = useState("");
  const [status, say] = useState("");
  if (!theme) return <p>{copy.badBuild}</p>;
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
    <section className={s.block} aria-label={copy.build}>
      <div className={s.row}>
        <img className={s.icon} src={theme.iconUrl} alt="" />
        <strong>
          {names.class} · {names.spec}
        </strong>
        <a href={buildLink(lang, code)}>{copy.calculator}</a>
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
          {failed ? copy.treeFailed : copy.treeLoading}
        </span>
      )}
      <div className={s.row}>
        <AtlasButton
          size="sm"
          onClick={async () => {
            try {
              await copyText(code);
              say(copy.copied);
            } catch {
              say(copy.copyByHand);
            }
          }}
        >
          {copy.copy}
        </AtlasButton>
        <span role="status">{status}</span>
      </div>
      <AtlasDisclosure summary={copy.code}>
        <code>{code}</code>
      </AtlasDisclosure>
    </section>
  );
}

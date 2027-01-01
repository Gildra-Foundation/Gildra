"use client";

import { useMemo } from "react";
import type { TalentCalculatorData } from "@/lib/talentCalculatorTypes";
import { EMPTY_PVP, encodeLoadout, encodePvp, sanitizeLoadout, type Loadout } from "@/lib/talentLoadoutState";
import type { PopularBuild } from "@/lib/talentPopularBuilds";
import type { TalentSpecTheme } from "@/lib/talentSpecThemes";
import { decodeWoWTalentLoadout } from "@/lib/wowTalentLoadout";
import { heroPathName, talentCalculatorCopy, talentThemeNames, type TalentCopyLang } from "./talentCalculatorCopy";
import bench from "./talentWorkbench.module.css";

type Props = {
  builds: PopularBuild[];
  data: TalentCalculatorData;
  theme: TalentSpecTheme;
  lang: TalentCopyLang;
  loadout: Loadout;
  heroIcon: (heroId: number) => string | undefined;
  onLoad: (loadout: Loadout, name: string) => void;
  /** A build of the other hero path: its page opens it. */
  onOtherHero: (build: string, heroId: number, pvp: string) => void;
};

const treesOf = (loadout: Loadout) => encodeLoadout(loadout.ranks, loadout.choices, EMPTY_PVP);

/** Builds of top players: one press loads the trees and leaves the PvP talents as they are. */
export function PopularBuilds({ builds, data, theme, lang, loadout, heroIcon, onLoad, onOtherHero }: Props) {
  const copy = talentCalculatorCopy[lang];
  // Builds of the hero tree on screen are decoded once, to load them and to mark the one in use.
  const shown = useMemo(() => {
    const presets = builds.map((build) => {
      const decoded = build.heroId && build.heroId !== data.heroSubtreeId ? null : decodeWoWTalentLoadout(data, build.loadout);
      const preset = decoded && !decoded.truncated ? sanitizeLoadout(data, { ...decoded, pvp: EMPTY_PVP }) : null;
      return { build, preset, trees: preset && treesOf(preset) };
    });
    // Two strings can draw the same trees (one keeps old points in the other hero tree): one button each.
    return presets.filter(({ trees }, index) => !trees || presets.findIndex((other) => other.trees === trees) === index);
  }, [builds, data]);
  if (!shown.length) return null;

  const current = treesOf(loadout);
  return <nav className={bench.strip} aria-label={copy.popularTitle} data-talent-presets="">
    <span className={bench.stripTitle} aria-hidden="true">{copy.popularTitle}</span>
    <ul>
      {shown.map(({ build, preset, trees }) => {
        const hero = theme.heroPaths.find((path) => path.id === build.heroId);
        const label = hero ? heroPathName(hero, lang) : talentThemeNames(theme, lang).spec;
        const icon = build.heroId ? heroIcon(build.heroId) : undefined;
        const share = `${Math.round(build.share * 100)}%`;
        const player = build.players[0]?.name ?? "";
        const load = () => {
          if (preset) onLoad({ ...preset, pvp: loadout.pvp }, copy.popularBuildName(label, player));
          else if (build.heroId && build.heroId !== data.heroSubtreeId) onOtherHero(build.loadout, build.heroId, encodePvp(loadout.pvp));
        };
        return <li key={build.loadout}>
          <button type="button" className={bench.chip} aria-pressed={trees === current} aria-label={copy.popularAria(label, share, player)} title={label} onClick={load}>
            {icon ? <img src={icon} alt="" width={22} height={22} decoding="async" /> : null}<b>{share}</b>{" "}<span>{player}</span>
          </button>
        </li>;
      })}
    </ul>
  </nav>;
}

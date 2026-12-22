import type { CSSProperties } from "react";
import { TalentHero } from "@/components/talents/TalentHero";
import { TalentTreePanel } from "@/components/talents/TalentTreePanel";
import { talentCalculatorCopy, type TalentCopyLang } from "@/components/talents/talentCalculatorCopy";
import page from "@/components/talents/talentAtlasPage.module.css";
import bench from "@/components/talents/talentWorkbench.module.css";
import panels from "@/components/talents/talentPanels.module.css";
import { TALENT_KINDS } from "@/lib/talentLoadoutState";
import type { TalentSpecTheme } from "@/lib/talentSpecThemes";
import { talentCalculatorSkeletonCopy } from "./talentCalculatorSkeletonCopy";

const Block = ({ width }: { width: number }) => <span className={panels.block} style={{ width } as CSSProperties} />;

/** Loading state: the same heading, toolbar and tree panels as the calculator, so nothing jumps. */
export function TalentCalculatorSkeleton({ lang = "ru", theme }: { lang?: TalentCopyLang; theme?: TalentSpecTheme }) {
  const copy = talentCalculatorCopy[lang];
  return <main className={page.page} lang={lang} data-talent-page="" aria-busy="true" aria-label={talentCalculatorSkeletonCopy[lang].loadingTheTalentCalculator}>
    {theme ? <TalentHero theme={theme} lang={lang} placeholder /> : null}
    <div className={bench.toolbar} aria-hidden="true">
      <div className={bench.pick}><Block width={188} /><Block width={290} /></div>
      <div className={bench.actions}><Block width={108} /><Block width={108} /><Block width={108} /><Block width={200} /></div>
    </div>
    <div className={bench.tabs} aria-hidden="true">{TALENT_KINDS.map((kind) => <button key={kind} type="button" tabIndex={-1} aria-pressed={kind === "class"}><span>{copy.treeTabs[kind]}</span><b>—</b></button>)}</div>
    <section className={bench.workspace}>
      <div className={bench.trees}>
        {TALENT_KINDS.map((kind) => <TalentTreePanel key={kind} variant={kind} title={copy.treeLabels[kind]} loading><div className={panels.tree} /></TalentTreePanel>)}
      </div>
    </section>
  </main>;
}

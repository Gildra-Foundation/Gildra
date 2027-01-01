"use client";
import { useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { RotateCcw } from "lucide-react";
import { CatalogGlyph } from "@/components/database/CatalogGlyph";
import { ResilientImage } from "@/components/media/ResilientImage";
import { useMediaQuery } from "@/lib/client/useMediaQuery";
import { mistsBuildQuery, parseMistsBuild, toggleMistsTalent, type MistsBuild } from "@/lib/wow/mists/types";
import { notifyLocaleQuery } from "@/components/platform/locale/useLocaleQuery";
import styles from "./mists.module.css";

type CalculatorTalent = { name: string; icon: string; meta: string[]; description: string };
export type CalculatorClass = {
  slug: string;
  color: string;
  specs: { slug: string; name: string; icon: string }[];
  tiers: { level: number; talents: CalculatorTalent[] }[];
};
type Copy = { spec: string; level: string; tiers: string; repair: string; reset: string; invalidSpec: string; extraTalents: string; accept: string; choose: string; remove: string };
type Spot = { tier: number; column: number };

function firstChoice(build: MistsBuild): Spot {
  const tier = build.picks.findIndex(Boolean);
  return tier < 0 ? { tier: 0, column: 0 } : { tier, column: build.picks[tier] - 1 };
}

function TalentCard({ talent }: { talent: CalculatorTalent }) {
  return <>
    <div className={styles.cardHead}>
      <ResilientImage src={talent.icon} alt="" width={44} height={44} fallback={<CatalogGlyph symbol="#ic-spark" />} />
      <h2>{talent.name}</h2>
    </div>
    {talent.meta.length > 0 && <ul className={styles.meta}>{talent.meta.map(line => <li key={line}>{line}</li>)}</ul>}
    <p className={styles.description}>{talent.description}</p>
  </>;
}

/**
 * Mists of Pandaria talents: one choice in each of six tiers. The build lives in the address
 * (`?spec=…&talents=…`), so a copied link opens the same build.
 */
export function MistsCalculator({ cls, initial, copy, share }: { cls: CalculatorClass; initial: MistsBuild; copy: Copy; share: ReactNode }) {
  const [build, restoreBuild] = useState(initial);
  const inlineDetail = useMediaQuery("(max-width: 900px), (hover: none)");
  const [shown, setShown] = useState(() => firstChoice(initial));
  const warning = [build.invalidSpec && copy.invalidSpec, build.extraTalents && copy.extraTalents].filter(Boolean).join(" ");

  // A class restored by Back may have cached server props from before the player edited or reset it.
  useLayoutEffect(() => {
    function restore() {
      const params = new URLSearchParams(window.location.search);
      const current = parseMistsBuild(cls, params.get("spec"), params.get("talents"));
      restoreBuild(current);
      setShown(firstChoice(current));
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [cls]);

  function commit(next: MistsBuild) {
    restoreBuild(next);
    window.history.replaceState(window.history.state, "", window.location.pathname + mistsBuildQuery(next));
    notifyLocaleQuery();
  }

  const pick = (tier: number, column: number) => {
    setShown({ tier, column });
    commit(toggleMistsTalent(build, tier, column));
  };
  const detail = cls.tiers[shown.tier].talents[shown.column];

  return <div className={styles.calculator} style={{ "--class-color": cls.color } as CSSProperties}>
    {warning && <div role="alert">
      {warning} <AtlasButton onClick={() => commit({ spec: build.spec, picks: build.picks, damaged: build.damaged })}>{copy.accept}</AtlasButton>
    </div>}
    <div className={styles.specs} role="group" aria-label={copy.spec}>
      {cls.specs.map(spec => <button key={spec.slug} type="button" className={styles.spec} disabled={!!warning} aria-pressed={build.spec === spec.slug}
        onClick={() => commit({ ...build, spec: build.spec === spec.slug ? null : spec.slug })}>
        <ResilientImage src={spec.icon} alt="" width={28} height={28} fallback={<CatalogGlyph symbol="#ic-spark" />} />{spec.name}
      </button>)}
      <span className={styles.share}>{!warning && share}</span>
      <button type="button" className={styles.reset} disabled={!warning && !build.spec && !build.picks.some(Boolean) && !build.damaged?.length}
        onClick={() => commit({ spec: null, picks: build.picks.map(() => 0) })}>
        <RotateCcw aria-hidden="true" />{copy.reset}
      </button>
    </div>

    {!!build.damaged?.length && <p role="alert">{copy.repair} {build.damaged.map(index => cls.tiers[index].level).join(", ")}.</p>}
    <div className={styles.board}>
      <ol className={styles.tiers} aria-label={copy.tiers}>
        {cls.tiers.map((tier, tierIndex) => <li key={tier.level} className={styles.tier}>
          <div className={styles.tierRow} role="group" aria-label={`${copy.level} ${tier.level}`}>
            <span className={styles.tierLevel} aria-hidden="true">{tier.level}</span>
            {tier.talents.map((talent, column) => {
              const chosen = build.picks[tierIndex] === column + 1;
              return <button key={talent.name} type="button" className={styles.talent} disabled={!!warning} aria-pressed={chosen}
                data-dimmed={build.picks[tierIndex] !== 0 && !chosen || undefined}
                data-shown={shown.tier === tierIndex && shown.column === column || undefined}
                aria-expanded={inlineDetail ? shown.tier === tierIndex && shown.column === column : undefined}
                onClick={event => {
                  if (!inlineDetail) return pick(tierIndex, column);
                  setShown({ tier: tierIndex, column });
                  // Opening the new details removes the previous card above the tapped row.
                  const row = event.currentTarget.closest("li");
                  requestAnimationFrame(() => row?.scrollIntoView({ block: "nearest", behavior: "instant" }));
                }}
                onPointerEnter={event => { if (!inlineDetail && event.pointerType === "mouse") setShown({ tier: tierIndex, column }); }}
                onFocus={event => {
                  // Touch focuses before click. Moving inline details then would move the button out from under the finger.
                  if (event.currentTarget.matches(":focus-visible")) setShown({ tier: tierIndex, column });
                }}>
                <ResilientImage src={talent.icon} alt="" width={40} height={40} fallback={<CatalogGlyph symbol="#ic-spark" />} />
                <span>{talent.name}</span>
              </button>;
            })}
          </div>
          {/* Phones: the text opens under its own row instead of a side panel far below. */}
          {shown.tier === tierIndex && <div className={styles.inlineDetail}>
            <TalentCard talent={detail} />
            <AtlasButton disabled={!!warning} onClick={() => pick(tierIndex, shown.column)}>
              {build.picks[tierIndex] === shown.column + 1 ? copy.remove : copy.choose}
            </AtlasButton>
          </div>}
        </li>)}
      </ol>
      <div className={styles.detailSlot}><aside className={styles.detail}><TalentCard talent={detail} /></aside></div>
    </div>
  </div>;
}

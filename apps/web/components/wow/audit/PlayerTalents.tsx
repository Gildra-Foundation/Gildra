"use client";

import { AtlasButton, AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyText } from "@gildra/atlas-ui/clipboard";
import { AtlasSection } from "@gildra/atlas-ui/AtlasSection";
import { TalentBuildCalculator } from "@/components/wow/shared/TalentBuildCalculator";
import type { TalentCalculatorData } from "@/lib/talentCalculatorData";
import auditStyles from "./characterProfile.module.css";
import styles from "./playerProfile.module.css";

type Copy = { talents: string; copyBuild: string; copied: string; openCalculator: string };

/** The player's active talents in the shared calculator, read-only, with the in-game string to copy or open in our calculator. */
export function PlayerTalents({ data, specSlug, loadout, calculatorHref, localePrefix, copy }: { data: TalentCalculatorData; specSlug: string; loadout: string; calculatorHref: string; localePrefix: "" | "/ru"; copy: Copy }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copyBuild = async () => {
    try {
      await copyText(loadout);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch { /* The clipboard can be refused; the calculator link still carries the build. */ }
  };
  return (
    <AtlasSection
      id="talents"
      title={copy.talents}
      className={styles.section}
      aside={<div className={styles.actions}>
        <AtlasButton onClick={() => void copyBuild()} icon={copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}>
          <span aria-live="polite">{copied ? copy.copied : copy.copyBuild}</span>
        </AtlasButton>
        <AtlasLinkButton variant="primary" href={calculatorHref}>{copy.openCalculator}</AtlasLinkButton>
      </div>}
    >
      <div className={auditStyles.tool}>
        <TalentBuildCalculator mode="shared" readOnly data={data} specSlug={specSlug} loadout={loadout} localePrefix={localePrefix} />
      </div>
    </AtlasSection>
  );
}

"use client";

import { useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasDialog } from "@gildra/atlas-ui/AtlasDialog";
import type { Lang } from "@/lib/i18n-paths";
import { PlayerProfilePicker } from "../shared/PlayerProfilePicker";
import { usePullRolePreference } from "../shared/usePullRolePreference";
import type { Cast } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import type { PullMechanic } from "./mdtPullIntel";
import type { PlayerAdvice } from "./playerAdvice";
import { PlayerSpellAdvice } from "./PlayerSpellAdvice";
import { talentsForProfile } from "./playerTalents";
import { canHelpWithMechanic, playerSpecs } from "./playerTools";
import { TalentImportPanel } from "./TalentImportPanel";
import styles from "./dungeonPage.module.css";

const mechanicActions = { interrupt: "Кик", stop: "Стоп", dispel: "Диспел", purge: "Пурж", focus: "Фокус", dodge: "Уклонение", defend: "Защита" } as const;
const mechanic = (cast: Cast): PullMechanic => ({ name: cast.name, source: "", action: mechanicActions[cast.action], role: cast.role, spellId: cast.id });

/**
 * The reader's class, spec and talent builds. Loaded when the dialog opens or a spec is already saved:
 * it carries the player catalogue and the talent decoder, which the map itself does not need.
 */
export default function PlayerSpecTools({ locale, open, onClose, onAdvice }: { locale: Lang; open: boolean; onClose: () => void; onAdvice: (advice: PlayerAdvice | null) => void }) {
  const copy = dungeonPageCopy[locale];
  const { profile, setProfile, setRole } = usePullRolePreference();
  const { classId, specId, talentString } = profile;
  const spec = playerSpecs.find((entry) => entry.id === specId && entry.classId === classId);
  const talents = useMemo(() => talentsForProfile({ classId, specId, talentString }), [classId, specId, talentString]);

  useEffect(() => {
    onAdvice(spec ? {
      spec: spec.name[locale], role: spec.role,
      helps: (cast) => canHelpWithMechanic(spec, mechanic(cast), talents.selection),
      render: (cast) => <PlayerSpellAdvice spec={spec} mechanic={mechanic(cast)} locale={locale} selectedSpells={talents.selection} />,
      clear: () => setProfile({ classId, specId: null }),
    } : null);
    // setProfile is a new function on every render; it always writes the same store.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, talents, locale, onAdvice, classId]);

  return (
    <AtlasDialog open={open} onClose={onClose} label={copy.specTitle} variant="sheet" className={styles.tokens}>
      <header className={styles.dialogHead}>
        <h2>{copy.specTitle}</h2>
        <AtlasButton variant="ghost" aria-label={copy.close} onClick={onClose}><X size={18} aria-hidden="true" /></AtlasButton>
      </header>
      <div className={styles.dialogBody}>
        <PlayerProfilePicker locale={locale} themeClassName={styles.tokens} profile={profile} onProfileChange={setProfile} onRoleChange={setRole} />
        <TalentImportPanel locale={locale} profile={profile} result={talents.result} onProfileChange={setProfile} onRoleChange={setRole} />
      </div>
    </AtlasDialog>
  );
}

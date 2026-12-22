import type { ReactNode } from "react";
import clsx from "clsx";
import type { TalentKind } from "@/lib/talentCalculatorData";
import { plateStyle } from "@/components/wow/shared/frames/paintedFrames";
import plate from "@/components/wow/shared/frames/plate.module.css";
import styles from "./TalentTreePanel.module.css";

type TalentTreePanelProps = {
  variant: TalentKind;
  title: string;
  iconSrc?: string;
  /** Points spent in this tree and how many it takes. */
  spent?: number;
  budget?: number;
  loading?: boolean;
  children: ReactNode;
};

/** One talent tree: its icon, name and points, then the grid, inside the thin rails of the talents kit. On phones the tabs above carry name and points. */
export function TalentTreePanel({ variant, title, iconSrc, spent, budget, loading = false, children }: TalentTreePanelProps) {
  return <article className={clsx(plate.rim, styles.panel)} style={plateStyle("talents", .12)} data-tree={variant} data-loading={loading || undefined}>
    <header className={styles.header}>
      {iconSrc ? <img src={iconSrc} alt="" width={28} height={28} decoding="async" draggable={false} /> : null}
      <h2>{title}</h2>
      {budget ? <span data-tree-points={variant} data-full={(spent ?? 0) >= budget || undefined}><b>{spent}<i>/{budget}</i></b></span> : null}
    </header>
    {children}
  </article>;
}

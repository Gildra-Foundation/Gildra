import type { ReactNode } from "react";
import { AtlasFrame } from "@/components/atlas";
import { TalentBackdrop } from "@/components/talents/TalentBackdrop";
import styles from "@/components/talents/talentAtlasPage.module.css";

/** Talent pages sit in the atlas frame with the talents scene behind the heading. */
export default function RussianTalentsLayout({ children }: { children: ReactNode }) {
  return <>
    <link rel="preconnect" href="https://render.worldofwarcraft.com" />
    <AtlasFrame lang="ru" as="div" className={styles.frame} dataAttributes={{ "data-talent-route": true }}>
      <TalentBackdrop />
      {children}
    </AtlasFrame>
  </>;
}

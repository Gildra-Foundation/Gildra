import styles from "./talentAtlasPage.module.css";

/** The one still picture behind the heading of a talent page. Decorative only. */
export function TalentBackdrop() {
  return <div className={styles.backdrop} aria-hidden="true" data-talent-backdrop>
    <img src="/assets/wow/loading/talents-hall-20261106.webp" srcSet="/assets/wow/loading/talents-hall-20261106-768.webp 768w, /assets/wow/loading/talents-hall-20261106.webp 1672w" sizes="100vw" width="1672" height="941" alt="" decoding="async" />
  </div>;
}

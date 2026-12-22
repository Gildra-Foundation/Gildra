import { getImageProps } from "next/image";
import styles from "./talentAtlasPage.module.css";

/** On phones the picture is cut by height (420px of a 16:9 scene), at half opacity: 600px of width is enough for it. */
const SIZES = "(max-width: 760px) 600px, 100vw";

/** The one still picture behind the heading of a talent page. Decorative only. */
export function TalentBackdrop() {
  const { props } = getImageProps({
    src: "/assets/wow/loading/talents-hall-20261106.webp", alt: "", width: 1672, height: 941, quality: 50,
    sizes: SIZES, loading: "eager", decoding: "async", fetchPriority: "high",
  });
  return <div className={styles.backdrop} aria-hidden="true" data-talent-backdrop>
    {/* eslint-disable-next-line @next/next/no-img-element -- optimized: getImageProps (same srcset as <Image>) */}
    <img {...props} alt="" />
  </div>;
}

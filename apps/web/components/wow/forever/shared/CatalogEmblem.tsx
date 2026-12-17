import Image from "next/image";
import styles from "./catalogPlate.module.css";

export function CatalogEmblem({ art, icon, size = 48 }: { art: string; icon: string; size?: number }) {
  return <>
    <span className={styles.art} aria-hidden="true"><Image src={art} alt="" fill unoptimized /></span>
    <span className={styles.seal} aria-hidden="true"><Image src={icon} width={size} height={size} alt="" unoptimized /></span>
  </>;
}

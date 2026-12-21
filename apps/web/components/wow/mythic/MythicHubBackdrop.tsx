import styles from "./mythicHubBackdrop.module.css";

/** The gateway painting behind the heading of the Mythic+ pages: one still picture, faded into the page. */
export function MythicHubBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true" data-mythic-hub-backdrop>
      <picture>
        <source media="(max-width: 767px)" srcSet="/assets/wow/mythic/hub/gateway-mobile.webp" width="640" height="1000" />
        <source media="(max-width: 1023px)" srcSet="/assets/wow/mythic/hub/gateway-768.webp" width="768" height="432" />
        <img src="/assets/wow/mythic/hub/gateway.webp" width="1672" height="941" alt="" loading="eager" fetchPriority="low" decoding="async" />
      </picture>
    </div>
  );
}

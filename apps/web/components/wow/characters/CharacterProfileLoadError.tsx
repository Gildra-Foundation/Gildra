import { ArrowLeft, RefreshCw } from "lucide-react";
import { AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { CharacterReconnectButton } from "./CharacterReconnectButton";
import { characterCopy, characterCrumbs } from "./characterCopy";
import styles from "./characterProfileLoadError.module.css";

type ErrorCode = "expired" | "forbidden" | "rate_limited" | "incomplete" | "unavailable";

/** A character profile that Battle.net could not return: what happened and the way forward. */
export function CharacterProfileLoadError({ locale, code, retryHref }: { locale: "en" | "ru"; code: ErrorCode; retryHref: string }) {
  const copy = characterCopy[locale];
  const [title, description] = copy.profile.errors[code];
  const prefix = locale === "ru" ? "/ru" : "";
  const reconnect = code === "expired" || code === "forbidden";
  return (
    <AtlasFrame lang={locale} dataAttributes={{ "data-character-atlas": true, "data-roster-view": "error" }}>
      <AtlasHero
        align="start"
        breadcrumbs={characterCrumbs(locale)}
        breadcrumbsLabel={copy.breadcrumbsLabel}
        title={title}
        lede={description}
        actions={<div className={styles.actions}>
          {reconnect
            ? <CharacterReconnectButton locale={locale} />
            : <AtlasLinkButton variant="primary" href={retryHref} prefetch={false} icon={<RefreshCw size={16} aria-hidden="true" />}>{copy.profile.retry}</AtlasLinkButton>}
          <AtlasLinkButton href={`${prefix}/account/retail#characters`} icon={<ArrowLeft size={16} aria-hidden="true" />}>{copy.profile.backToRoster}</AtlasLinkButton>
        </div>}
      />
    </AtlasFrame>
  );
}

"use client";

import { useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { useBrowserConsent } from "@/lib/browserConsent";
import { cookieSettingsCopy } from "./cookieSettingsCopy";
import styles from "./legal.module.css";

export function CookieSettings({ lang }: { lang: "en" | "ru" }) {
  const [consent, choose] = useBrowserConsent();
  const [temporary, setTemporary] = useState(false);
  const t = cookieSettingsCopy[lang];
  return <section id="cookies" aria-labelledby="cookie-settings">
    <h2 id="cookie-settings">{t.title}</h2>
    <p>{t.help}</p>
    <div className={styles.actions}>
      {(["accepted", "declined"] as const).map(value => (
        <AtlasButton key={value} variant={consent === value ? "primary" : "secondary"} aria-pressed={consent === value}
          onClick={() => setTemporary(!choose(value))}>{t[value]}</AtlasButton>
      ))}
    </div>
    <p role="status">{consent === "accepted" ? t.allowed : consent === "declined" ? t.denied : t.pending} {temporary && t.temporary}</p>
  </section>;
}

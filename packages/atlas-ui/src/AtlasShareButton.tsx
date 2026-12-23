"use client";

import { Share2 } from "lucide-react";
import { AtlasButton } from "./AtlasButton";
import { copyText } from "./clipboard";
import { shareUrl } from "./shareUrl";
import { notify } from "./toast";
import styles from "./AtlasShareButton.module.css";

const copy = {
  en: { share: "Share", copied: "Link copied", failed: "Could not copy the link" },
  ru: { share: "Поделиться", copied: "Ссылка скопирована", failed: "Не удалось скопировать ссылку" },
} as const;

/** Shares the address of the page: the share sheet of the system on a phone, a copied link elsewhere. Goes into `toolbar` of `AtlasHero`. */
export function AtlasShareButton({ title, locale }: {
  /** Name of the page in the share sheet. */
  title: string;
  locale: "en" | "ru";
}) {
  const t = copy[locale];
  async function share() {
    const url = shareUrl(location);
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if ((error as DOMException)?.name === "AbortError") return;
      }
    }
    try {
      await copyText(url);
      notify(t.copied, { locale });
    } catch {
      notify(t.failed, { tone: "negative", locale });
    }
  }

  return <AtlasButton variant="ghost" data-share="" icon={<Share2 aria-hidden="true" />} onClick={share}><span className={styles.label}>{t.share}</span></AtlasButton>;
}

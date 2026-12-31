"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { useBrowserConsent } from "@/lib/browserConsent";
import styles from "./cookieNotice.module.css";

const SPACE = "--cookie-notice-space";

const copy = {
  ru: { label: "Файлы cookie", text: "WowArcana хранит настройки в браузере. С вашего согласия сайт сохраняет историю поиска и страниц и собирает анонимную статистику. Подробнее — в", link: "политике конфиденциальности", accept: "Принять", decline: "Отклонить" },
  en: { label: "Cookies", text: "WowArcana stores preferences in your browser. With your consent, it saves recent searches and pages and collects anonymous usage statistics. See the", link: "privacy policy", accept: "Accept", decline: "Decline" },
} as const;

/**
 * The one cookie notice of the site. Shown once; the choice lives in
 * localStorage. Honest: no trackers — only settings and anonymous statistics.
 * CookieNoticeGate decides where it may appear and loads it when idle.
 */
export function CookieNotice() {
  const [consent, choose] = useBrowserConsent();
  const visible = !consent;
  const notice = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const text = copy[pathname === "/ru" || pathname?.startsWith("/ru/") ? "ru" : "en"];

  // The space the notice covers at the bottom of the viewport (--cookie-notice-space):
  // atlas pages reserve it under their content (app/styles/atlas-pages.css), so a
  // short page's legal line rests just above the notice and a long one scrolls clear.
  // The property does not inherit (@property in atlas-pages.css): it is written on
  // the few boxes that read it ([data-cookie-notice-space]), including ones a later
  // page mounts. Declared on <html>, it restyled every element of the page.
  useEffect(() => {
    const element = notice.current;
    if (!visible || !element) return;
    let space = "";
    const apply = () => {
      for (const box of document.querySelectorAll<HTMLElement>("[data-cookie-notice-space]")) {
        if (box.style.getPropertyValue(SPACE) !== space) box.style.setProperty(SPACE, space);
      }
    };
    const measure = () => {
      const bottom = Number.parseFloat(getComputedStyle(element).bottom) || 0;
      space = `${Math.ceil(element.offsetHeight + bottom)}px`;
      apply();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const content = document.getElementById("atlas-content");
    const mounts = new MutationObserver(apply);
    if (content) mounts.observe(content, { childList: true, subtree: true });
    // The notification host mounts directly under body on the first toast.
    mounts.observe(document.body, { childList: true });
    return () => {
      observer.disconnect();
      mounts.disconnect();
      for (const box of document.querySelectorAll<HTMLElement>("[data-cookie-notice-space]")) box.style.removeProperty(SPACE);
    };
  }, [visible]);

  if (!visible) return null;
  return (
    <aside ref={notice} className={styles.notice} role="region" aria-label={text.label} data-atlas-scope>
      <p className={styles.text}>
        {text.text}{" "}
        <Link href={text === copy.ru ? "/ru/privacy" : "/privacy"} prefetch={false}>{text.link}</Link>.
      </p>
      <div className={styles.actions}>
        <AtlasButton variant="primary" size="sm" onClick={() => choose("accepted")}>{text.accept}</AtlasButton>
        <AtlasButton variant="ghost" size="sm" onClick={() => choose("declined")}>{text.decline}</AtlasButton>
      </div>
    </aside>
  );
}

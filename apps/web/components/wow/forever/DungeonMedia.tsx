"use client";
import { useEffect } from "react";
import styles from "./dungeonWeather.module.css";

export function DungeonMedia() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-forever="dungeons"]');
    if (!root) return;
    const fallback = (image: EventTarget | null) => {
      if (!(image instanceof HTMLImageElement)) return;
      const card = image.closest("[data-instance-frame]");
      if (!card && !root.dataset.foreverDungeon) return;
      if (!card && !image.closest("[data-portrait], [data-dungeon-icon]")) return;
      if (image.dataset.fallback) {
        image.style.visibility = "hidden";
        return;
      }
      image.dataset.fallback = "true";
      image.removeAttribute("srcset");
      if (!card) image.classList.add(styles.missing);
      image.src = card ? "/assets/wow/loading/dungeon.webp" : `/images/wow/forever/crests/${root.dataset.foreverDungeon}.webp`;
    };
    const handle = (event: Event) => fallback(event.target);
    root.addEventListener("error", handle, true);
    for (const image of root.querySelectorAll("img")) {
      if (image.complete && !image.naturalWidth) fallback(image);
    }
    return () => root.removeEventListener("error", handle, true);
  }, []);
  return null;
}

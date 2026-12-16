"use client";
import { useRef, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { MapPin, Star, X } from "lucide-react";
import gates from "@/lib/data/wow/mythicEntrances";
import { ZoneTiles } from "../shared/dungeons/ZoneTiles";
import { useDungeonStars } from "../shared/dungeons/useDungeonSave";
import { translate, type Language } from "./guideCopy";
import s from "./guide.module.css";
import r from "../shared/dungeons/run.module.css";

type Props = { slug: keyof typeof gates; locale: Language; name: string };
export function SeasonStar({ slug, name, locale }: Props) {
  const [stars, toggle] = useDungeonStars("midnight-season-2");
  return (
    <AtlasButton
      size="sm"
      aria-pressed={stars.includes(slug)}
      aria-label={translate(locale)("Favorite", "Избранное") + " · " + name}
      onClick={() => toggle(slug)}
    >
      <Star size={16} fill={stars.includes(slug) ? "currentColor" : "none"} />
    </AtlasButton>
  );
}
export function SeasonEntrance({ slug, name, locale }: Props) {
  const gate = gates[slug],
    t = translate(locale),
    dialog = useRef<HTMLDialogElement>(null),
    view = useRef<HTMLDivElement>(null);
  const [open, show] = useState(false),
    [zoom, scale] = useState(1);
  const pos = (gate.x * 100).toFixed(1) + ", " + (gate.y * 100).toFixed(1);
  function focus(z: number) {
    scale(z);
    requestAnimationFrame(() => {
      const el = view.current;
      if (el) el.scrollTo(el.scrollWidth * gate.x - el.clientWidth / 2, el.scrollHeight * gate.y - el.clientHeight / 2);
    });
  }
  return (
    <>
      <AtlasButton
        size="sm"
        icon={<MapPin size={16} />}
        aria-haspopup="dialog"
        onClick={() => {
          show(true);
          dialog.current?.showModal();
          focus(1);
        }}
      >
        {t("Entrance", "Вход")} · {pos}
      </AtlasButton>
      <dialog ref={dialog} className={r.modal} aria-label={name} onClose={() => show(false)}>
        <div className={s.bar}>
          <strong>{name}</strong>
          <AtlasButton size="sm" aria-label={t("Close", "Закрыть")} onClick={() => dialog.current?.close()}>
            <X size={15} />
          </AtlasButton>
        </div>
        <div ref={view} className={r.viewport}>
          {open && (
            <div
              className={r.zone}
              style={{
                width: zoom * 100 + "%",
                gridTemplateColumns: "repeat(4," + 25600 / gate.width + "%)",
                gridTemplateRows: "repeat(3," + 25600 / gate.height + "%)",
              }}
            >
              <ZoneTiles base={"/maps/tiles/" + t("", "ru/") + gate.map + "/2"} ru={locale === "ru"} />
              <span className={s.pin} style={{ left: gate.x * 100 + "%", top: gate.y * 100 + "%" }}>
                <MapPin size={28} />
              </span>
            </div>
          )}
        </div>
        <div className={s.bar}>
          <AtlasButton size="sm" onClick={() => focus(zoom === 1 ? 2 : 1)}>
            {zoom === 1 ? "200%" : "100%"}
          </AtlasButton>
          <a href={t("", "/ru") + "/wow/map/" + gate.map + "-" + gate.slug}>
            {gate.region[locale]} · {gate.zone[locale]}
          </a>
          <code>
            /way #{gate.map} {pos.replace(",", "")}
          </code>
        </div>
      </dialog>
    </>
  );
}

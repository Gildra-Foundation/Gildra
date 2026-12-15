import { useEffect, useRef, useState } from "react";
import { MapPinned, X } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { MapViewport } from "../../shared/dungeons/foreverMap/MapViewport";
import { floors } from "./interiors";
import type { RaidId } from "./raidInfo";
import { raidCopy } from "./raidCopy";
import { routeCopy } from "./routeCopy";
import s from "./interior.module.css";
import styles from "./observations.module.css";

const copy = {
  ru: {
    show: "Места боя",
    note: "Кольцо отмечает выбранную точку. Остальные метки показывают, где ещё противника видели в бою. Порядок точек условный.",
    caution: "Противник мог переместиться. По записи нельзя определить место появления или состав пака.",
  },
  en: {
    show: "Combat locations",
    note: "The ring marks the selected location. Other dots show where else this enemy was seen in combat. The order is arbitrary.",
    caution: "The enemy may have moved. These records cannot confirm spawn points or pack membership.",
  },
};

export function RaidSightings({ slug, lang, name, positions }: {
  slug: RaidId; lang: Lang; name: string; positions: number[][];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState<number | null>(null);
  useEffect(() => {
    if (selected !== null && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);
  if (!positions.length || floors[slug].length !== 1) return null;
  const c = copy[lang];
  const floor = floors[slug][0];
  const [x, y] = positions[selected ?? 0];
  return <>
    <AtlasButton size="sm" aria-haspopup="dialog" aria-label={c.show + " · " + name} onClick={() => select(0)}>
      <MapPinned aria-hidden="true" />{c.show} · {positions.length}
    </AtlasButton>
    {selected !== null && <dialog ref={dialog} onClose={() => select(null)} className={s.modal} aria-label={name}>
      <div className={s.bar}>
        <strong className={styles.actor}>{name}</strong>
        <AtlasButton size="sm" aria-label={raidCopy[lang].close} onClick={() => dialog.current?.close()}><X /></AtlasButton>
      </div>
      <div className={s.scroll}>
        <MapViewport src={"/images/wow/forever/raids/interior/" + floor.art} lang={lang} width={1024} height={683}
          label={floor[lang] + " · " + name} activePoint={{ x, y }}>
          {positions.map(([left, top], i) => <i key={i} aria-hidden="true" className={styles.dot}
            data-selected={selected === i} style={{ left: left + "%", top: top + "%" }} />)}
        </MapViewport>
      </div>
      <div className={s.navigation}>
        {positions.length > 1 && <AtlasButton size="sm" disabled={!selected} onClick={() => select(selected - 1)}>{routeCopy[lang].previous}</AtlasButton>}
        <strong aria-live="polite" aria-atomic="true">{selected + 1} / {positions.length}</strong>
        {positions.length > 1 && <AtlasButton size="sm" disabled={selected === positions.length - 1} onClick={() => select(selected + 1)}>{routeCopy[lang].next}</AtlasButton>}
      </div>
      <p>{positions.length > 1 && c.note + " "}{c.caution}</p>
    </dialog>}
  </>;
}

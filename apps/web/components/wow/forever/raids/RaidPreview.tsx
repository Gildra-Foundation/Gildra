import { useEffect, useRef } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { useDungeonLocation } from "../../shared/dungeons/useDungeonLocation";
import { usePartyRole } from "../../shared/dungeons/useDungeonSave";
import { AbilityIcon } from "../DungeonIcon";
import { PartyRole } from "../PartyRole";
import { TacticBrief } from "../TacticBrief";
import { routeCopy } from "./routeCopy";
import { previewCopy, rolePreview } from "./previewCopy";
import previews from "./spellPreview.json";
import s from "./raid.module.css";

export function RaidPreview({ boss, lang, name }: { boss: string; lang: Lang; name: string }) {
  const [role] = usePartyRole();
  const hash = useDungeonLocation().split("#")[1];
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!hash || !/^preview-\d+$/.test(hash)) return;
    const target = panel.current?.querySelector("#" + hash);
    if (!target || !panel.current) return;
    panel.current.open = true;
    target.scrollIntoView({ block: "center" });
  }, [hash, boss]);
  const key = boss as keyof typeof previews;
  const data = previews[key];
  if (!data) return null;
  const c = previewCopy[lang];
  const labels = routeCopy[lang].roles;
  const rows = (["tank", "healer", "dps"] as const).map((id, i) => ({
    id, label: labels[i + 1], text: rolePreview[key][id][lang],
  })).filter(row => role === "all" || row.id === role);
  return <section className={s.preview} data-raid-preview={boss}>
    <h4>{c.title}</h4>
    <p>{c.warning} {data.slug === "sonya-darkhallow" && c.warden}</p>
    <PartyRole lang={lang} />
    <TacticBrief title={name + " · " + c.short} lang={lang} lines={rows.map(row => row.label + " — " + row.text)}>
      <dl className={s.roles}>{rows.map(row => <div key={row.id}><dt>{row.label}</dt><dd>{row.text}</dd></div>)}</dl>
    </TacticBrief>
    <details ref={panel} className={s.events}>
      <summary>{c.list} · {data.skills.length}</summary>
      <ol>{data.skills.map(skill => {
        const id = "preview-" + skill.id;
        return <li key={skill.id} id={id} aria-current={id === hash ? "location" : undefined}>
          <div><AbilityIcon src={skill.icon} /></div>
          <span>{skill.name[lang]} <small>{lang === "ru" && skill.name.en + " · "}#{skill.id}</small>
            <span>{skill.effect[lang]}</span>
          </span>
        </li>;
      })}</ol>
    </details>
    <small>{c.sources} · <a target="_blank" rel="noreferrer" href={"https://umbralmarket.com/forever/guides/barrow-deeps/" + data.slug}>Umbral Market ↗</a>
      {" · "}<a target="_blank" rel="noreferrer" href="https://swingtimer.com/raids/barrow-deeps/">Swing Timer ↗</a>
    </small>
  </section>;
}

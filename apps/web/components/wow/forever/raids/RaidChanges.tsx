import type { Lang } from "@/lib/i18n-paths";
import s from "./raid.module.css";

const notes: Record<string, Record<Lang, string>> = {
  "barrow-deeps": {
    ru: "Урон в ближнем бою снижен на 25%. У матриарха яд срабатывает реже. Рассекающий удар громилы задевает до трёх целей. Значения из журнала ниже приведены без пересчёта. Время каждого замера относительно правок неизвестно.",
    en: "Melee damage fell by 25%. Matriarch poison ticks less often and the Brute’s cleave hits up to three targets. The log below preserves raw readings. Individual observations cannot be dated relative to the hotfix.",
  },
  "hyjal-summit": {
    ru: "Урон в ближнем бою снижен на 25%. Снежный великан реже даёт залп по группе. Он задевает до десяти игроков, но каждый получает на 20% больше урона. Кольцо льда наносит вдвое меньше урона.",
    en: "Melee damage fell by 25%. Snow Giants cast their volley less often. It hits up to ten players for 20% more damage per target. Frost Nova damage was halved.",
  },
  Chillhowl: {
    ru: "Здоровье снижено на 20%, урон снежной бури на 10%. Исправлен двойной удар одним сталагмитом.",
    en: "Health fell by 20% and Blizzard damage by 10%. A single stalagmite should no longer hit twice.",
  },
  "Khalith the Dreadspinner": {
    ru: "У босса и Арракса на 10% меньше здоровья. Первый удар порчи ослаблен на 10%, периодический урон сохранился.",
    en: "Khalith and Arrax lost 10% health. Ruinous Blight hits 10% less on application, with unchanged periodic damage.",
  },
  Amethrax: {
    ru: "Урон от пульсации жеоды снижен на 10%.",
    en: "Geode Pulse deals 10% less damage.",
  },
  "Elder Tangleclaw": {
    ru: "У босса, четырёх тотемов и сокрушающих вод на 20% меньше здоровья.",
    en: "The boss, all four totems and Crushing Waters lost 20% health.",
  },
  "Well of Sorrow": {
    ru: "У колодца и осквернённых слёз на 20% меньше здоровья. Урон за каждый эффект подавляющей мощи снижен на 20%.",
    en: "The well and its tears lost 20% health. Each stack of Power Overwhelming deals 20% less damage.",
  },
  Bandalar: {
    ru: "У босса и древней на 20% меньше здоровья. Урон ауры шипов снижен на 15%.",
    en: "The boss and treants lost 20% health. Thorn damage fell by 15%.",
  },
  "Time-Lost Battalion": {
    ru: "Урон хаотической атаки и фазового разрыва снижен на 10%.",
    en: "Chaotic Attack and Phasic Rend each deal 10% less damage.",
  },
  "Old Gloomlurker": {
    ru: "У чудовищ из тумана на 25% меньше здоровья. Вопль наносит на 10% меньше урона.",
    en: "Mist-Forgotten Horrors lost 25% health and Gruesome Wail deals 10% less damage.",
  },
  "Elder Minderel": {
    ru: "У обоих противников на 10% меньше здоровья. Начальный и периодический урон лунного огня снижен на 10%.",
    en: "Both enemies lost 10% health. Moonfire deals 10% less damage on impact and on each tick.",
  },
  "Ancient of Decay": {
    ru: "У босса на 20% меньше здоровья. Урон от микоза снижен на 20%.",
    en: "The boss lost 20% health and Mycosis deals 20% less damage.",
  },
  "Gharalis the Abyssal": {
    ru: "Первый удар кипящего крика ослаблен на 10%, последующие тики на 20%.",
    en: "Boiling Scream deals 10% less damage on impact and 20% less on subsequent ticks.",
  },
  "Anara Chillwind": {
    ru: "Звездопад фиксирует место удара в конце каста. Выходите из отметки сразу. До попадания есть дополнительные 0,5 сек. Здоровье босса, урон лунного каскада и периодический урон сингулярности снижены на 20%.",
    en: "Starfall locks the marked location at cast completion. Move out immediately. You have an extra 0.5 seconds before impact. Boss health, Lunar Cascade damage and Singularity ticks fell by 20%.",
  },
  "The Wild King": {
    ru: "Урон от падения снов снижен на 10%. Исправлены пропуски этой способности и созыва духов. Готовьтесь к обоим кастам.",
    en: "Dreamfall deals 10% less damage. The boss could previously skip Dreamfall or Convoke the Spirits. Prepare for both casts.",
  },
};

export function RaidChanges({ subject, lang }: { subject: string; lang: Lang }) {
  const note = notes[subject]?.[lang];
  if (!note) return null;
  return <details className={s.events} data-raid-changes={subject}>
    <summary>{lang === "ru" ? "Изменения от 10 декабря 2026" : "December 10, 2026 changes"}</summary>
    <p>{note}</p>
    <a target="_blank" rel="noreferrer" href="https://us.forums.blizzard.com/en/wow/t/wow-forever-raid-adjustments-%E2%80%93-december-10/2446356/1">Blizzard ↗</a>
  </details>;
}

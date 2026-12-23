"use client";
import { useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import {
  covers,
  type Draft,
  type Fields,
  type Snapshot,
} from "@/lib/articles/model";
import type { Lang } from "@/lib/i18n-paths";
import { previous } from "@/lib/articles/actions";
import s from "./articles.module.css";

export function Covers({
  lang,
  value,
  pick,
}: {
  lang: Lang;
  value: string;
  pick: (url: string) => void;
}) {
  return (
    <details>
      <summary>{lang === "ru" ? "Выбрать обложку" : "Choose cover"}</summary>
      <div className={s.covers}>
        {covers.map((cover) => (
          <button
            type="button"
            aria-pressed={value.endsWith(cover.url)}
            key={cover.url}
            onClick={() => pick(new URL(cover.url, location.origin).href)}
          >
            <img alt={cover[lang]} loading="lazy" src={cover.url} />
          </button>
        ))}
      </div>
    </details>
  );
}
export function Versions({
  lang,
  draft,
  restore,
}: {
  lang: Lang;
  draft: Draft;
  restore: (f: Fields) => void;
}) {
  const ru = lang === "ru";
  const [list, set] = useState<Snapshot[]>();
  const [state, message] = useState("");
  const [selected, select] = useState<number>();
  const item = list?.find((row) => row.revision === selected);
  async function load() {
    message(ru ? "Загрузка…" : "Loading…");
    try {
      const rows = await previous(lang, draft.id);
      if (!rows) throw Error();
      set(rows);
      select(rows[0]?.revision);
      message(
        rows.length ? "" : ru ? "Предыдущих версий нет" : "No older versions",
      );
    } catch {
      message(ru ? "Не удалось открыть историю" : "Could not load versions");
    }
  }
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary>{ru ? "История изменений" : "Version history"}</summary>
      <div className={s.stack}>
        {state && <span role="status">{state}</span>}
        {item && (
          <>
            <AtlasSelect
              aria-label={ru ? "Версия" : "Version"}
              value={selected}
              onChange={(e) => select(Number(e.target.value))}
            >
              {list?.map((row) => (
                <option key={row.revision} value={row.revision}>
                  №{row.revision} · {new Date(row.saved).toLocaleString(lang)}
                </option>
              ))}
            </AtlasSelect>
            <strong>{item.fields.title}</strong>
            <p className={s.past}>{item.fields.body}</p>
            <AtlasButton
              size="sm"
              onClick={() =>
                restore({
                  ...item.fields,
                  slug: draft.locked ? draft.fields.slug : item.fields.slug,
                })
              }
            >
              {ru ? "Вернуть в редактор" : "Restore to editor"}
            </AtlasButton>
          </>
        )}
      </div>
    </details>
  );
}
export function Templates({
  lang,
  apply,
}: {
  lang: Lang;
  apply: (v: string) => void;
}) {
  const ru = lang === "ru";
  const samples = ru
    ? [
        [
          "Гайд",
          "Для кого этот гайд и в какой версии игры он проверен.\n\n## Подготовка\n\n- Что взять с собой\n\n## Порядок действий\n\n1. Первый шаг\n2. Второй шаг\n\n## Частые ошибки\n\nКак их избежать.",
        ],
        [
          "Билд",
          "Класс, специализация и режим игры.\n\n## Таланты\n\nКод импорта и ключевые таланты.\n\n## Ротация\n\n### Одна цель\n\n### Группа противников\n\n## Когда сменить билд",
        ],
        [
          "Тактика",
          "Босс и сложность.\n\n## Первая фаза\n\n## Вторая фаза\n\n## По ролям\n\n- **Танки** — \n- **Лекари** — \n- **Бойцы** — ",
        ],
        [
          "Новость",
          "Что изменилось и кого это касается.\n\n## Главное\n\n- Изменение\n\n## Что делать игроку\n\n[Источник](https://)",
        ],
      ]
    : [
        [
          "Guide",
          "Game version and audience.\n\n## Preparation\n\n- Requirements\n\n## Walkthrough\n\n1. First step\n2. Second step\n\n## Common mistakes",
        ],
        [
          "Build",
          "Class, spec and mode.\n\n## Talents\n\nImport string\n\n## Rotation\n\n### Single target\n\n### Multiple targets\n\n## Alternatives",
        ],
        [
          "Strategy",
          "Boss and difficulty.\n\n## Phase one\n\n## Phase two\n\n## Assignments\n\n- **Tanks**\n- **Healers**\n- **Damage dealers**",
        ],
        [
          "News",
          "Who is affected and when.\n\n## Changes\n\n- Change\n\n## Next steps\n\n[Source](https://)",
        ],
      ];
  return (
    <AtlasSelect
      aria-label={ru ? "Шаблон" : "Template"}
      value=""
      onChange={(e) => {
        if (e.target.value) apply(e.target.value);
      }}
    >
      <option value="">{ru ? "Шаблон текста" : "Text template"}</option>
      {samples.map(([title, text]) => (
        <option key={title} value={text}>
          {title}
        </option>
      ))}
    </AtlasSelect>
  );
}

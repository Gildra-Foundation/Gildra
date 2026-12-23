"use client";
import { useEffect, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { p, type Lang } from "@/lib/i18n-paths";
import { permission } from "@/lib/articles/actions";
import type { Candidate } from "@/lib/articles/access";
import {
  initial,
  slugFor,
  limits,
  type Draft,
  type Fields,
} from "@/lib/articles/model";
import { Versions } from "./Tools";
import s from "./articles.module.css";
import ui from "./editor.module.css";

type Editing = {
  f: Fields;
  change: (key: keyof Fields, value: string) => void;
};

export function TextField({
  f,
  change,
  name,
  label,
  placeholder = "",
  readOnly,
}: Editing & {
  name: keyof Fields;
  label: string;
  placeholder?: string;
  readOnly?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        value={f[name]}
        placeholder={placeholder}
        readOnly={readOnly}
        maxLength={limits[name]}
        onChange={(e) => change(name, e.target.value)}
      />
    </label>
  );
}

/** What a search engine shows: address, title, description and a preview of the three. */
export function SearchPanel({
  lang,
  f,
  change,
  host,
  locked,
}: Editing & { lang: Lang; host: string; locked?: boolean }) {
  const ru = lang === "ru";
  return (
    <details className={ui.panel} open>
      <summary>{ru ? "Поиск и SEO" : "Search and SEO"}</summary>
      <div className={s.stack}>
        <TextField
          {...{ f, change }}
          name="slug"
          label={ru ? "Адрес статьи" : "URL slug"}
          placeholder={slugFor(f.title)}
          readOnly={locked}
        />
        <TextField
          {...{ f, change }}
          name="seo"
          label={ru ? "Заголовок для поиска" : "SEO title"}
          placeholder={f.title}
        />
        <label>
          {ru ? "Описание для поиска" : "Meta description"}
          <textarea
            name="description"
            rows={3}
            value={f.description}
            maxLength={limits.description}
            placeholder={f.summary}
            onChange={(e) => change("description", e.target.value)}
          />
        </label>
        <div className={s.snippet}>
          <span>
            {ru ? "В поиске" : "Search preview"} ·{" "}
            {(f.seo || f.title).length + 12} /{" "}
            {(f.description || f.summary).length}{" "}
            {ru ? "знаков" : "characters"}
          </span>
          <small>
            {host}
            {p(lang, "/articles")}/{f.slug || slugFor(f.title)}
          </small>
          <strong>{f.seo || f.title} — WowArcana</strong>
          {f.description || f.summary}
        </div>
      </div>
    </details>
  );
}

/** Scheduling, older versions and withdrawal of the open article. */
export function PublishPanel({
  lang,
  current,
  submit,
  restore,
}: {
  lang: Lang;
  current: Draft;
  submit: (action: string, date?: string) => void;
  restore: (fields: Fields) => void;
}) {
  const ru = lang === "ru";
  // A saved draft has used the entered time: it belongs to the version it was typed for.
  const [entered, enter] = useState({ current, date: "" });
  const date = entered.current === current ? entered.date : "";
  const [zone, setZone] = useState("");
  useEffect(
    () => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone),
    [],
  );
  return (
    <div className={ui.panel}>
      <h2>{ru ? "Публикация" : "Publishing"}</h2>
      <details className={s.stack}>
        <summary>
          {ru ? "Публикация по расписанию" : "Schedule publication"}
          {current.scheduled && zone
            ? " · " +
              new Date(current.scheduled).toLocaleString(lang) +
              " " +
              zone
            : ""}
        </summary>
        <div className={s.row}>
          <label>
            {ru ? "Дата и время" : "Date and time"} · {zone}
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => enter({ current, date: e.target.value })}
            />
          </label>
          <AtlasButton
            disabled={!date}
            onClick={() => submit("schedule", date)}
          >
            {current.scheduled
              ? ru
                ? "Обновить расписание"
                : "Reschedule"
              : ru
                ? "Запланировать"
                : "Schedule"}
          </AtlasButton>
          {current.scheduled && (
            <AtlasButton onClick={() => submit("cancel")}>
              {ru ? "Отменить расписание" : "Cancel schedule"}
            </AtlasButton>
          )}
        </div>
        <small>
          {ru
            ? "Выйдет версия на момент планирования. Чтобы включить новые правки, обновите расписание. Публикация вручную отменит таймер."
            : "The scheduled snapshot is fixed. Reschedule to include edits. Publishing manually cancels the schedule."}
        </small>
      </details>
      {current.id && (
        <Versions
          key={current.id + current.revision}
          lang={lang}
          draft={current}
          restore={restore}
        />
      )}
      {current.live && (
        <AtlasButton
          size="sm"
          onClick={() => {
            const fields = { ...initial };
            for (const key of Object.keys(initial) as (keyof Fields)[])
              fields[key] = current.live?.[key] ?? "";
            restore(fields);
          }}
        >
          {ru
            ? "Вернуть опубликованный текст"
            : "Restore published version"}
        </AtlasButton>
      )}
      {current.live && (
        <AtlasButton onClick={() => submit("withdraw")}>
          {ru ? "Снять с публикации" : "Withdraw"}
        </AtlasButton>
      )}
    </div>
  );
}

export function AccessPanel({
  lang,
  pending,
}: {
  lang: Lang;
  pending: Candidate;
}) {
  const ru = lang === "ru";
  return (
    <details className={ui.panel}>
      <summary>{ru ? "Доступ к редактору" : "Editor access"}</summary>
      <form className={s.row} action={permission}>
        <span>
          {pending.character
            .split("--")
            .pop()
            ?.replace(/^./, (c) => c.toUpperCase())}{" "}
          · {pending.tag}
        </span>
        <input type="hidden" name="tag" value={pending.tag} />
        <AtlasButton
          type="submit"
          name="allow"
          value={pending.approved ? "no" : "yes"}
        >
          {pending.approved
            ? ru
              ? "Отозвать доступ"
              : "Revoke access"
            : ru
              ? "Дать доступ к редактору"
              : "Grant editor access"}
        </AtlasButton>
      </form>
    </details>
  );
}

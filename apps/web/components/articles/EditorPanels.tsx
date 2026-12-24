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
import { editorCopy } from "./editorCopy";
import { Versions } from "./Tools";
import type { ArticleAction } from "./useArticleDraft";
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
  const copy = editorCopy[lang];
  return (
    <details className={ui.panel} open>
      <summary>{copy.seo}</summary>
      <div className={s.stack}>
        <TextField
          {...{ f, change }}
          name="slug"
          label={copy.slug}
          placeholder={slugFor(f.title)}
          readOnly={locked}
        />
        <TextField
          {...{ f, change }}
          name="seo"
          label={copy.seoTitle}
          placeholder={f.title}
        />
        <label>
          {copy.seoDescription}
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
            {copy.searchPreview} ·{" "}
            {(f.seo || f.title).length + 12} /{" "}
            {(f.description || f.summary).length}{" "}
            {copy.characters}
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
  submit: (action: ArticleAction, date?: string) => void;
  restore: (fields: Fields) => void;
}) {
  const copy = editorCopy[lang];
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
      <h2>{copy.publishing}</h2>
      <details className={s.stack}>
        <summary>
          {copy.schedule}
          {current.scheduled && zone
            ? " · " +
              new Date(current.scheduled).toLocaleString(lang) +
              " " +
              zone
            : ""}
        </summary>
        <div className={s.row}>
          <label>
            {copy.dateTime} · {zone}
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
            {current.scheduled ? copy.reschedule : copy.scheduleIt}
          </AtlasButton>
          {current.scheduled && (
            <AtlasButton onClick={() => submit("cancel")}>
              {copy.cancelSchedule}
            </AtlasButton>
          )}
        </div>
        <small>{copy.scheduleNote}</small>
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
          {copy.restoreLive}
        </AtlasButton>
      )}
      {current.live && (
        <AtlasButton onClick={() => submit("withdraw")}>
          {copy.withdraw}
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
  const copy = editorCopy[lang];
  return (
    <details className={ui.panel}>
      <summary>{copy.access}</summary>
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
          {pending.approved ? copy.revoke : copy.grant}
        </AtlasButton>
      </form>
    </details>
  );
}

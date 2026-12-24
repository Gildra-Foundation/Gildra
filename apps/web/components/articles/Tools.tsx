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
import { editorCopy } from "./editorCopy";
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
      <summary>{editorCopy[lang].chooseCover}</summary>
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
  const copy = editorCopy[lang];
  const [list, set] = useState<Snapshot[]>();
  const [state, message] = useState("");
  const [selected, select] = useState<number>();
  const item = list?.find((row) => row.revision === selected);
  async function load() {
    message(copy.loading);
    try {
      const rows = await previous(lang, draft.id);
      if (!rows) throw Error();
      set(rows);
      select(rows[0]?.revision);
      message(rows.length ? "" : copy.noVersions);
    } catch {
      message(copy.versionsFailed);
    }
  }
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary>{copy.history}</summary>
      <div className={s.stack}>
        {state && <span role="status">{state}</span>}
        {item && (
          <>
            <AtlasSelect
              aria-label={copy.version}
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
              {copy.restore}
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
  const copy = editorCopy[lang];
  return (
    <AtlasSelect
      aria-label={copy.template}
      value=""
      onChange={(e) => {
        if (e.target.value) apply(e.target.value);
      }}
    >
      <option value="">{copy.textTemplate}</option>
      {copy.templates.map(([title, text]) => (
        <option key={title} value={text}>
          {title}
        </option>
      ))}
    </AtlasSelect>
  );
}

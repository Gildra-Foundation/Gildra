"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Columns2, Eye, Pencil, Settings2 } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Candidate } from "@/lib/articles/access";
import { limits, minutes, wordCount, type Draft, type Fields } from "@/lib/articles/model";
import type { Lang } from "@/lib/i18n-paths";
import { Body } from "./Body";
import { EditorBar } from "./EditorBar";
import { editorCopy } from "./editorCopy";
import { AccessPanel, PublishPanel, SearchPanel, TextField } from "./EditorPanels";
import { Covers, Templates } from "./Tools";
import { useArticleDraft } from "./useArticleDraft";
import ui from "./editor.module.css";
import s from "./articles.module.css";

const Visual = dynamic(() => import("./Visual"), { ssr: false });
export function Editor({
  lang,
  entries,
  scope,
  host,
  pending,
}: {
  lang: Lang;
  entries: Draft[];
  scope: string;
  host: string;
  pending?: Candidate;
}) {
  const copy = editorCopy[lang];
  const [preview, show] = useState(false);
  const [focus, concentrate] = useState(false);
  const [split, side] = useState(false);
  const { all, current, fields: f, busy, working, status, change, replace, select, submit } =
    useArticleDraft({
      lang,
      entries,
      scope,
      onMissing(fields) {
        // The author's field is among the settings, the text is behind the preview.
        if (fields.includes("author")) {
          side(false);
          concentrate(false);
        }
        if (fields.includes("body")) show(false);
      },
    });
  const words = wordCount(f.body);
  const field = (name: keyof Fields, label: string, placeholder?: string) => (
    <TextField {...{ f, change, name, label, placeholder }} />
  );
  const rendered =
    preview || split ? (
      <div className={s.view + " " + ui.preview}>
        <h2>{f.title || copy.preview}</h2>
        <p>{f.summary}</p>
        {!f.body && !f.cover ? (
          <p>{copy.emptyPreview}</p>
        ) : (
          <Body lang={lang} text={f.body} cover={f.cover} />
        )}
      </div>
    ) : null;
  return (
    <div className={s.editor + " " + ui.studio}>
      <fieldset disabled={busy} className={s.stack}>
        <EditorBar
          {...{ lang, all, current, status, submit }}
          select={(next) => {
            if (!select(next)) return;
            side(false);
            concentrate(false);
            show(false);
          }}
        />
        <div
          className={ui.columns}
          data-mode={split ? "split" : focus ? "focus" : "normal"}
        >
          <div className={ui.panel}>
            <div className={ui.section}>
              <h2>{copy.article}</h2>
              <AtlasButton
                size="sm"
                icon={<Settings2 size={16} aria-hidden />}
                aria-pressed={!focus && !split}
                onClick={() => {
                  if (split) {
                    side(false);
                    concentrate(false);
                  } else concentrate(!focus);
                }}
              >
                {focus || split ? copy.showSettings : copy.hideSettings}
              </AtlasButton>
            </div>
            {field("title", copy.headline, copy.headlineHint)}
            <label>
              {copy.summary}
              <textarea
                name="summary"
                placeholder={copy.summaryHint}
                rows={2}
                maxLength={limits.summary}
                value={f.summary}
                onChange={(e) => change("summary", e.target.value)}
              />
            </label>
            <div className={ui.section}>
              {!preview && (
                <Templates
                  lang={lang}
                  apply={(value) => {
                    if (!f.body.trim() || confirm(copy.replaceBody)) {
                      change("body", value);
                      show(false);
                    }
                  }}
                />
              )}
              <span>
                {copy.words} · {words} · {minutes(words)} {copy.minutes}
              </span>
            </div>
            <div className={ui.modes}>
              <AtlasButton
                aria-pressed={preview}
                icon={
                  preview ? (
                    <Pencil size={16} aria-hidden />
                  ) : (
                    <Eye size={16} aria-hidden />
                  )
                }
                size="sm"
                onClick={() => {
                  side(false);
                  show(!preview);
                }}
              >
                {preview ? copy.edit : copy.preview}
              </AtlasButton>
              <AtlasButton
                size="sm"
                className={ui.splitToggle}
                icon={<Columns2 size={16} aria-hidden />}
                aria-pressed={split}
                onClick={() => {
                  show(false);
                  side(!split);
                }}
              >
                {split ? copy.hidePreview : copy.sideBySide}
              </AtlasButton>
            </div>
            {preview && rendered}
            <div className={ui.writing} hidden={preview}>
              <Visual
                key={current.id}
                lang={lang}
                text={f.body}
                busy={busy}
                change={(value) => change("body", value)}
                cover={(url) => change("cover", url)}
                working={working}
              />
            </div>
          </div>
          {split && rendered}
          <aside className={ui.settings} hidden={split || focus}>
            <div className={ui.panel}>
              <h2>{copy.settings}</h2>
              {field("category", copy.category, copy.categoryHint)}
              {field("author", copy.author)}
              {field("cover", copy.cover, "https://…")}
              <Covers
                lang={lang}
                value={f.cover}
                pick={(url) => change("cover", url)}
              />
              {f.cover.startsWith("https://") && (
                <img
                  className={s.thumb}
                  src={f.cover}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
            <SearchPanel
              lang={lang}
              f={f}
              change={change}
              host={host}
              locked={current.locked}
            />
            <PublishPanel
              key={current.id}
              lang={lang}
              current={current}
              submit={submit}
              restore={(fields) => {
                if (replace(fields)) show(false);
              }}
            />
          </aside>
        </div>
      </fieldset>
      {pending && <AccessPanel lang={lang} pending={pending} />}
    </div>
  );
}

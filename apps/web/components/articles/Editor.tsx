"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AtlasButton, AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasPanel } from "@gildra/atlas-ui/AtlasPanel";
import { p, type Lang } from "@/lib/i18n-paths";
import { permission, updateArticle } from "@/lib/articles/actions";
import type { Candidate } from "@/lib/articles/access";
import {
  initial,
  slugFor,
  limits,
  type Draft,
  type Fields,
} from "@/lib/articles/model";
import { Body } from "./Body";
import s from "./articles.module.css";

const empty: Draft = { id: "", revision: 0, fields: initial, live: null };
export function Editor({
  lang,
  entries,
  pending,
}: {
  lang: Lang;
  entries: Draft[];
  pending?: Candidate;
}) {
  const ru = lang === "ru";
  const root = p(lang, "/articles");
  const slug = useSearchParams().get("post");
  const [all, setAll] = useState(entries);
  const [current, setCurrent] = useState(
    entries.find((d) => d.fields.slug === slug) || empty,
  );
  const [f, set] = useState(current.fields);
  const [busy, working] = useState(false);
  const [preview, show] = useState(false);
  const [status, say] = useState("");
  const body = useRef<HTMLTextAreaElement>(null);
  const dirty = f !== current.fields;
  useEffect(() => {
    if (!dirty) return;
    function guard(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  function select(next: Draft) {
    if (
      dirty &&
      !confirm(
        ru ? "Сбросить несохранённые изменения?" : "Discard unsaved changes?",
      )
    )
      return;
    setCurrent(next);
    set(next.fields);
    say("");
    show(false);
  }
  function change(key: keyof Fields, value: string) {
    set({ ...f, [key]: value });
    say("");
  }
  function field(key: keyof Fields, label: string, placeholder = "") {
    return (
      <label>
        {label}
        <input
          name={key}
          value={f[key]}
          placeholder={placeholder}
          readOnly={key === "slug" && !!current.locked}
          maxLength={limits[key]}
          onChange={(e) => change(key, e.target.value)}
        />
      </label>
    );
  }
  function insert(before: string, after = "", sample = ru ? "Текст" : "Text") {
    const el = body.current!;
    const start = el.selectionStart,
      end = el.selectionEnd;
    const selection = f.body.slice(start, end) || sample;
    const prefix =
      before.startsWith("\n") && start === 0 ? before.slice(1) : before;
    change(
      "body",
      f.body.slice(0, start) + prefix + selection + after + f.body.slice(end),
    );
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selection.length,
      );
    });
  }
  async function submit(action: string) {
    if (
      action === "withdraw" &&
      !confirm(ru ? "Снять статью с публикации?" : "Withdraw this article?")
    )
      return;
    working(true);
    say("");
    const data = new FormData();
    Object.entries(f).forEach(([k, v]) => data.set(k, v));
    data.set("id", current.id);
    data.set("revision", String(current.revision));
    data.set("action", action);
    try {
      const { draft, error } = await updateArticle(lang, data);
      if (!draft) {
        say(
          error === "conflict"
            ? ru
              ? "Адрес занят или статья изменилась. Скопируйте правки перед обновлением страницы."
              : "URL taken or article changed. Copy edits before refreshing."
            : error === "denied"
              ? ru
                ? "Проверьте вход в Battle.net."
                : "Check your Battle.net session."
              : error === "invalid"
                ? ru
                  ? "Проверьте заголовок, адрес и HTTPS обложки. Для публикации нужны автор, анонс и текст."
                  : "Check title, slug and HTTPS cover. Publishing requires author, summary and text."
                : ru
                  ? "Ошибка сохранения"
                  : "Save failed",
        );
        return;
      }
      setCurrent(draft);
      set(draft.fields);
      setAll([draft, ...all.filter((d) => d.id !== draft.id)]);
      say(
        action === "publish"
          ? ru
            ? "Опубликовано"
            : "Published"
          : action === "withdraw"
            ? ru
              ? "Снято с публикации"
              : "Withdrawn"
            : ru
              ? "Черновик сохранён"
              : "Draft saved",
      );
    } catch {
      say(
        ru
          ? "Не удалось сохранить. Повторите попытку."
          : "Could not save. Try again.",
      );
    } finally {
      working(false);
    }
  }
  return (
    <div className={s.editor}>
      {pending && (
        <AtlasPanel>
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
        </AtlasPanel>
      )}
      <AtlasPanel>
        <fieldset disabled={busy} className={s.stack}>
          <div className={s.row}>
            <select
              aria-label={ru ? "Выбрать статью" : "Choose article"}
              value={current.id}
              onChange={(e) =>
                select(all.find((d) => d.id === e.target.value) || empty)
              }
            >
              <option value="">{ru ? "Новая статья" : "New article"}</option>
              {all.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.live
                    ? ru
                      ? "Опубликовано"
                      : "Published"
                    : ru
                      ? "Черновик"
                      : "Draft"}{" "}
                  · {d.fields.title}
                </option>
              ))}
            </select>
            <AtlasButton onClick={() => select(empty)}>
              {ru ? "+ Создать" : "+ New"}
            </AtlasButton>
            {current.live && (
              <AtlasLinkButton href={root + "/" + current.live.slug}>
                {ru ? "Открыть статью" : "View article"}
              </AtlasLinkButton>
            )}
          </div>
          <div className={s.columns}>
            <div className={s.stack}>
              {field("title", ru ? "Заголовок" : "Headline")}
              {field("summary", ru ? "Анонс" : "Summary")}
              <div className={s.row}>
                <AtlasButton size="sm" onClick={() => show(!preview)}>
                  {preview
                    ? ru
                      ? "К тексту"
                      : "Edit"
                    : ru
                      ? "Предпросмотр"
                      : "Preview"}
                </AtlasButton>
                {!preview && (
                  <>
                    <AtlasButton size="sm" onClick={() => insert("\n## ")}>
                      H2
                    </AtlasButton>
                    <AtlasButton size="sm" onClick={() => insert("\n### ")}>
                      H3
                    </AtlasButton>
                    <AtlasButton size="sm" onClick={() => insert("**", "**")}>
                      <b>{ru ? "Жирный" : "Bold"}</b>
                    </AtlasButton>
                    <AtlasButton size="sm" onClick={() => insert("\n- ")}>
                      {ru ? "Список" : "List"}
                    </AtlasButton>
                    <AtlasButton
                      size="sm"
                      onClick={() => insert("[", "](https://)")}
                    >
                      {ru ? "Ссылка" : "Link"}
                    </AtlasButton>
                    <AtlasButton
                      size="sm"
                      onClick={() =>
                        insert(
                          "\n![",
                          "](https://)",
                          ru ? "Описание" : "Alt text",
                        )
                      }
                    >
                      {ru ? "Картинка" : "Image"}
                    </AtlasButton>
                  </>
                )}
              </div>
              {preview ? (
                <div>
                  <h2>{f.title}</h2>
                  <p>{f.summary}</p>
                  <Body text={f.body} cover={f.cover} />
                </div>
              ) : (
                <textarea
                  ref={body}
                  aria-label={ru ? "Текст статьи" : "Article text"}
                  rows={15}
                  maxLength={limits.body}
                  placeholder={
                    ru ? "Текст статьи в Markdown" : "Article text in Markdown"
                  }
                  value={f.body}
                  onChange={(e) => change("body", e.target.value)}
                />
              )}
            </div>
            <div className={s.stack}>
              {field("author", ru ? "Подпись автора" : "Author")}
              {field("cover", ru ? "Обложка" : "Cover", "https://…")}
              {field(
                "slug",
                ru ? "Адрес статьи" : "URL slug",
                slugFor(f.title),
              )}
              {field("seo", ru ? "Заголовок для поиска" : "SEO title", f.title)}
              {field(
                "description",
                ru ? "Описание для поиска" : "Meta description",
                f.summary,
              )}
              <div className={s.snippet}>
                <small>
                  dev.wowarcana.com{root}/{f.slug || slugFor(f.title)}
                </small>
                <strong>{f.seo || f.title} — WowArcana</strong>
                {f.description || f.summary}
              </div>
            </div>
          </div>
          <div className={s.row}>
            <AtlasButton onClick={() => submit("save")}>
              {ru ? "Сохранить черновик" : "Save draft"}
            </AtlasButton>
            <AtlasButton variant="primary" onClick={() => submit("publish")}>
              {current.live
                ? ru
                  ? "Обновить публикацию"
                  : "Update post"
                : ru
                  ? "Опубликовать"
                  : "Publish"}
            </AtlasButton>
            {current.live && (
              <AtlasButton onClick={() => submit("withdraw")}>
                {ru ? "Снять с публикации" : "Withdraw"}
              </AtlasButton>
            )}
            <span role="status">
              {busy
                ? ru
                  ? "Сохранение…"
                  : "Saving…"
                : status ||
                  (dirty
                    ? ru
                      ? "Есть несохранённые правки"
                      : "Unsaved changes"
                    : "")}
            </span>
          </div>
        </fieldset>
      </AtlasPanel>
    </div>
  );
}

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
import { Templates, Covers, Versions } from "./Tools";
import { wordCount, minutes } from "@/lib/articles/model";
import { Insert } from "./Insert";
import { Body } from "./Body";
import s from "./articles.module.css";

const empty: Draft = { id: "", revision: 0, fields: initial, live: null };
export function Editor({
  lang,
  entries,
  scope,
  pending,
}: {
  lang: Lang;
  entries: Draft[];
  scope: string;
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
  const [date, when] = useState("");
  const [zone, setZone] = useState("");
  useEffect(
    () => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone),
    [],
  );
  const [busy, working] = useState(false);
  const [preview, show] = useState(false);
  const [status, say] = useState("");
  const body = useRef<HTMLTextAreaElement>(null);
  const dirty = f !== current.fields;
  const [split, side] = useState(false);
  const [cached, cache] = useState(false);
  const key = "articles:" + scope + ":" + lang;
  const words = wordCount(f.body);
  const missing = [
    !f.title.trim() && (ru ? "заголовок" : "title"),
    !f.author.trim() && (ru ? "автор" : "author"),
    !f.summary.trim() && (ru ? "анонс" : "summary"),
    !f.body.trim() && (ru ? "текст" : "body"),
  ].filter(Boolean);
  function forget() {
    try {
      sessionStorage.removeItem(key);
    } catch {}
    cache(false);
  }
  useEffect(() => {
    try {
      const value = sessionStorage.getItem(key);
      if (!value) return;
      const saved = JSON.parse(value);
      const target = saved.id ? entries.find((d) => d.id === saved.id) : empty;
      if (
        !target ||
        !saved.fields ||
        !Object.keys(initial).every((k) => typeof saved.fields[k] === "string")
      )
        return;
      if (
        confirm(
          ru
            ? "Вернуть несохранённый текст из этой вкладки?"
            : "Restore unsaved changes from this tab?",
        )
      ) {
        setCurrent({ ...target, revision: saved.revision });
        set(saved.fields);
        say(ru ? "Восстановлено из вкладки" : "Recovered from this tab");
      } else sessionStorage.removeItem(key);
    } catch {}
  }, [key]);
  useEffect(() => {
    if (!dirty) return;
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({
          id: current.id,
          revision: current.revision,
          fields: f,
        }),
      );
      cache(true);
    } catch {
      cache(false);
    }
  }, [dirty, f, key, current]);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        !(e.ctrlKey || e.metaKey) ||
        e.altKey ||
        (e.key.toLowerCase() !== "s" && e.code !== "KeyS")
      )
        return;
      e.preventDefault();
      if (!busy) void submit("save");
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });
  function replace(fields: Fields) {
    if (
      dirty &&
      !confirm(ru ? "Заменить текущие правки?" : "Replace unsaved changes?")
    )
      return;
    set(fields);
    say("");
    show(false);
  }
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
    forget();
    when("");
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
  function embed(markup: string) {
    const el = body.current;
    if (!el) return;
    const start = el.selectionStart,
      end = el.selectionEnd;
    set((old) => ({
      ...old,
      body: old.body.slice(0, start) + markup + old.body.slice(end),
    }));
    say("");
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + markup.length, start + markup.length);
    });
  }
  async function submit(action: string) {
    if (busy) return;
    if (action === "schedule" && !(+new Date(date) > Date.now())) {
      say(ru ? "Выберите время в будущем" : "Choose a future time");
      return;
    }
    if ((action === "publish" || action === "schedule") && missing.length) {
      say(
        (ru ? "Заполните поля — " : "Complete these fields — ") +
          missing.join(", "),
      );
      return;
    }
    if (!f.title.trim()) {
      say(ru ? "Введите заголовок" : "Enter a headline");
      return;
    }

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
    if (action === "schedule") data.set("due", new Date(date).toISOString());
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
      forget();
      when("");
      setCurrent(draft);
      set(draft.fields);
      setAll([draft, ...all.filter((d) => d.id !== draft.id)]);
      say(
        action === "schedule"
          ? ru
            ? "Запланировано"
            : "Scheduled"
          : action === "cancel"
            ? ru
              ? "Публикация отменена"
              : "Schedule canceled"
            : action === "publish"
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
                  {d.scheduled
                    ? ru
                      ? "По расписанию"
                      : "Scheduled"
                    : d.live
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
          <div className={split ? s.columns + " " + s.split : s.columns}>
            <div className={s.stack}>
              {field("title", ru ? "Заголовок" : "Headline")}
              <label>
                {ru ? "Анонс" : "Summary"}
                <textarea
                  name="summary"
                  rows={2}
                  maxLength={limits.summary}
                  value={f.summary}
                  onChange={(e) => change("summary", e.target.value)}
                />
              </label>
              <div className={s.row}>
                <Templates
                  lang={lang}
                  apply={(value) => {
                    if (
                      !f.body.trim() ||
                      confirm(
                        ru
                          ? "Заменить текст шаблоном?"
                          : "Replace the body with this template?",
                      )
                    ) {
                      change("body", value);
                      show(false);
                    }
                  }}
                />
                <span>
                  {ru ? "Слов" : "Words"} · {words} · {minutes(words)}{" "}
                  {ru ? "мин чтения" : "min read"}
                </span>
              </div>
              <div className={s.row}>
                <AtlasButton
                  size="sm"
                  onClick={() => {
                    side(false);
                    show(!preview);
                  }}
                >
                  {preview
                    ? ru
                      ? "К тексту"
                      : "Edit"
                    : ru
                      ? "Предпросмотр"
                      : "Preview"}
                </AtlasButton>
                <AtlasButton
                  size="sm"
                  className={s.splitToggle}
                  aria-pressed={split}
                  onClick={() => {
                    show(false);
                    side(!split);
                  }}
                >
                  {split
                    ? ru
                      ? "Скрыть просмотр"
                      : "Hide preview"
                    : ru
                      ? "Рядом"
                      : "Side by side"}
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
                    <AtlasButton size="sm" onClick={() => insert("*", "*")}>
                      <i>{ru ? "Курсив" : "Italic"}</i>
                    </AtlasButton>
                    <AtlasButton size="sm" onClick={() => insert("\n> ")}>
                      {ru ? "Цитата" : "Quote"}
                    </AtlasButton>
                    <AtlasButton size="sm" onClick={() => insert("\n1. ")}>
                      1.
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
              {!preview && (
                <Insert
                  key={current.id}
                  lang={lang}
                  insert={embed}
                  cover={(url) => change("cover", url)}
                  working={working}
                />
              )}
              {preview ? (
                <div className={s.view}>
                  <h2>{f.title}</h2>
                  <p>{f.summary}</p>
                  <Body lang={lang} text={f.body} cover={f.cover} />
                </div>
              ) : (
                <textarea
                  ref={body}
                  aria-label={ru ? "Текст статьи" : "Article text"}
                  rows={20}
                  maxLength={limits.body}
                  placeholder={
                    ru ? "Текст статьи в Markdown" : "Article text in Markdown"
                  }
                  value={f.body}
                  onChange={(e) => change("body", e.target.value)}
                />
              )}
            </div>
            {split && (
              <div className={s.view}>
                <h2>{f.title}</h2>
                <p>{f.summary}</p>
                <Body lang={lang} text={f.body} cover={f.cover} />
              </div>
            )}
            <div className={s.stack} hidden={split}>
              {field(
                "category",
                ru ? "Рубрика" : "Category",
                ru ? "Например, Гайды" : "e.g. Guides",
              )}
              {field("author", ru ? "Подпись автора" : "Author")}
              {field("cover", ru ? "Обложка" : "Cover", "https://…")}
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
                <span>
                  {ru ? "В поиске" : "Search preview"} ·{" "}
                  {(f.seo || f.title).length + 12} /{" "}
                  {(f.description || f.summary).length}{" "}
                  {ru ? "знаков" : "characters"}
                </span>
                <small>
                  dev.wowarcana.com{root}/{f.slug || slugFor(f.title)}
                </small>
                <strong>{f.seo || f.title} — WowArcana</strong>
                {f.description || f.summary}
              </div>
              {current.id && (
                <Versions
                  key={current.id + current.revision}
                  lang={lang}
                  draft={current}
                  restore={replace}
                />
              )}
              {current.live && (
                <AtlasButton
                  size="sm"
                  onClick={() => {
                    const fields = { ...initial };
                    for (const key of Object.keys(initial) as (keyof Fields)[])
                      fields[key] = current.live?.[key] ?? "";
                    replace(fields);
                  }}
                >
                  {ru
                    ? "Вернуть опубликованный текст"
                    : "Restore published version"}
                </AtlasButton>
              )}
            </div>
          </div>
          <details className={s.stack} key={current.id + "-schedule"}>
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
                  onChange={(e) => when(e.target.value)}
                />
              </label>
              <AtlasButton disabled={!date} onClick={() => submit("schedule")}>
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
          <div className={s.row + " " + s.saveBar}>
            <AtlasButton title="Ctrl / ⌘ + S" onClick={() => submit("save")}>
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
                    ? cached
                      ? ru
                        ? "Копия сохранена во вкладке"
                        : "Backed up in this tab"
                      : ru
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

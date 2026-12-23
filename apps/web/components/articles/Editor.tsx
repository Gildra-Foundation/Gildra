"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AtlasButton, AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import {
  Eye,
  Columns2,
  Save,
  Plus,
  ExternalLink,
  Pencil,
  Settings2,
} from "lucide-react";
import ui from "./editor.module.css";
import { p, type Lang } from "@/lib/i18n-paths";
import { updateArticle } from "@/lib/articles/actions";
import type { Candidate } from "@/lib/articles/access";
import {
  initial,
  limits,
  type Draft,
  type Fields,
} from "@/lib/articles/model";
import { Templates, Covers } from "./Tools";
import { AccessPanel, PublishPanel, SearchPanel, TextField } from "./EditorPanels";
import { wordCount, minutes } from "@/lib/articles/model";
import dynamic from "next/dynamic";
import { Body } from "./Body";
import s from "./articles.module.css";

const Visual = dynamic(() => import("./Visual"), { ssr: false });
const empty: Draft = { id: "", revision: 0, fields: initial, live: null };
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

  const dirty = f !== current.fields;
  const [focus, concentrate] = useState(false);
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
    side(false);
    concentrate(false);
    setCurrent(next);
    set(next.fields);
    say("");
    show(false);
  }
  function change(key: keyof Fields, value: string) {
    set({ ...f, [key]: value });
    say("");
  }
  const field = (name: keyof Fields, label: string, placeholder?: string) => (
    <TextField {...{ f, change, name, label, placeholder }} />
  );
  async function submit(action: string, date = "") {
    if (busy) return;
    if (action === "schedule" && !(+new Date(date) > Date.now())) {
      say(ru ? "Выберите время в будущем" : "Choose a future time");
      return;
    }
    if ((action === "publish" || action === "schedule") && missing.length) {
      if (!f.author.trim()) {
        side(false);
        concentrate(false);
      }
      if (!f.body.trim()) show(false);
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
  const rendered =
    preview || split ? (
      <div className={s.view + " " + ui.preview}>
        <h2>{f.title || (ru ? "Предпросмотр" : "Preview")}</h2>
        <p>{f.summary}</p>
        {!f.body && !f.cover ? (
          <p>
            {ru
              ? "Здесь появится текст статьи."
              : "Your article will appear here."}
          </p>
        ) : (
          <Body lang={lang} text={f.body} cover={f.cover} />
        )}
      </div>
    ) : null;
  return (
    <div className={s.editor + " " + ui.studio}>
      <fieldset disabled={busy} className={s.stack}>
        <div className={ui.command}>
          <div className={ui.pick}>
            <AtlasSelect
              className={ui.choice}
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
            </AtlasSelect>
            <AtlasButton
              icon={<Plus size={16} aria-hidden />}
              onClick={() => select(empty)}
            >
              {ru ? "Создать" : "New"}
            </AtlasButton>
            {current.live && (
              <AtlasLinkButton
                icon={<ExternalLink size={16} aria-hidden />}
                href={root + "/" + current.live.slug}
              >
                {ru ? "Открыть статью" : "View article"}
              </AtlasLinkButton>
            )}
          </div>
          <div className={ui.save}>
            <AtlasButton
              icon={<Save size={17} aria-hidden />}
              title="Ctrl / ⌘ + S"
              onClick={() => submit("save")}
            >
              {ru ? "Сохранить черновик" : "Save draft"}
            </AtlasButton>
            <AtlasButton
              variant="primary"
              className={ui.publish}
              onClick={() => submit("publish")}
            >
              <span className={ui.ink}>
                {current.live
                  ? ru
                    ? "Обновить публикацию"
                    : "Update post"
                  : ru
                    ? "Опубликовать"
                    : "Publish"}
              </span>
            </AtlasButton>
          </div>{" "}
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
        <div
          className={ui.columns}
          data-mode={split ? "split" : focus ? "focus" : "normal"}
        >
          <div className={ui.panel}>
            <div className={ui.section}>
              <h2>{ru ? "Материал" : "Article"}</h2>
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
                {focus || split
                  ? ru
                    ? "Показать настройки"
                    : "Show settings"
                  : ru
                    ? "Скрыть настройки"
                    : "Hide settings"}
              </AtlasButton>
            </div>
            {field(
              "title",
              ru ? "Заголовок" : "Headline",
              ru ? "Название статьи" : "Article title",
            )}
            <label>
              {ru ? "Анонс" : "Summary"}
              <textarea
                name="summary"
                placeholder={
                  ru
                    ? "Коротко расскажите, о чём статья"
                    : "Briefly introduce your article"
                }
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
              )}
              <span>
                {ru ? "Слов" : "Words"} · {words} · {minutes(words)}{" "}
                {ru ? "мин чтения" : "min read"}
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
                className={ui.splitToggle}
                icon={<Columns2 size={16} aria-hidden />}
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
              <h2>{ru ? "Параметры статьи" : "Article settings"}</h2>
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
              restore={replace}
            />
          </aside>
        </div>
      </fieldset>
      {pending && <AccessPanel lang={lang} pending={pending} />}
    </div>
  );
}

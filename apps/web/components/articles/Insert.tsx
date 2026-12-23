"use client";
import { useEffect, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import type { Lang } from "@/lib/i18n-paths";
import type { LibraryRecordView } from "@/components/library/libraryRecordView";
import { buildTheme, buildLink, inspectBuild } from "./Build";
import { Pins, mapLink, type Pin, type Location } from "./Pins";
import s from "./blocks.module.css";

type Props = { lang: Lang; insert: (text: string) => void };
function label(v: string) {
  return v.trim().replace(/[\[\]\\\r\n]/g, " ");
}
function Search({ lang, insert, kind }: { kind: string } & Props) {
  const ru = lang === "ru";
  const [q, set] = useState("");
  const [rows, list] = useState<LibraryRecordView[]>([]);
  const [status, say] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    list([]);
    say("");
    if (q.trim().length < 2) return;
    say(ru ? "Поиск…" : "Searching…");
    const timer = setTimeout(() => {
      const params = new URLSearchParams({
        q: q.trim(),
        lang,
        dataset: kind,
        product: "wow",
      });
      fetch("/api/platform/library/suggest?" + params, {
        signal: controller.signal,
      })
        .then((r) => {
          if (!r.ok) throw Error();
          return r.json();
        })
        .then((data) => {
          if (!controller.signal.aborted) {
            list(data.records);
            say(
              data.records.length
                ? ""
                : ru
                  ? "Ничего не найдено"
                  : "No matches",
            );
          }
        })
        .catch(() => {
          if (!controller.signal.aborted)
            say(ru ? "Поиск недоступен" : "Search unavailable");
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, lang, kind, ru]);
  return (
    <>
      <label>
        {ru ? "Поиск в библиотеке" : "Search library"}
        <input
          type="search"
          maxLength={150}
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <span role="status">{status}</span>
      <div className={s.results}>
        {rows.map((row) => (
          <button
            type="button"
            key={row.id}
            onClick={() =>
              insert("[" + label(row.name) + "](" + row.href + ")")
            }
          >
            {row.iconUrl && <img className={s.icon} alt="" src={row.iconUrl} />}
            {row.name} · {row.externalId}
          </button>
        ))}
      </div>
    </>
  );
}
function MapEditor({ lang, insert }: Props) {
  const ru = lang === "ru";
  const [all, set] = useState<Location[]>([]);
  const [q, query] = useState("");
  const [id, choose] = useState(94);
  const [failed, fail] = useState(false);
  const [pins, change] = useState<Pin[]>([]);
  const [x, setX] = useState("50"),
    [y, setY] = useState("50");
  const [title, name] = useState("");
  const found = all.filter(
    (m) =>
      m.name.toLowerCase().includes(q.trim().toLowerCase()) ||
      String(m.id) === q.trim(),
  );
  const map = found.find((m) => m.id === id) ?? found[0];
  function add(a: number, b: number) {
    if (
      pins.length >= 12 ||
      !Number.isFinite(a + b) ||
      a < 0 ||
      b < 0 ||
      a > 100 ||
      b > 100
    )
      return;
    change([
      ...pins,
      {
        x: a,
        y: b,
        name: title.trim() || (ru ? "Точка " : "Point ") + (pins.length + 1),
      },
    ]);
    name("");
  }
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/wow/articles/maps?lang=" + lang, { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(set)
      .catch(() => {
        if (!c.signal.aborted) fail(true);
      });
    return () => c.abort();
  }, [lang]);
  return (
    <>
      <label>
        {ru ? "Найти зону" : "Find a zone"}
        <input
          type="search"
          value={q}
          disabled={!!pins.length}
          onChange={(e) => query(e.target.value)}
        />
      </label>
      {map ? (
        <>
          <AtlasSelect
            className={s.select}
            aria-label={ru ? "Карта зоны" : "Zone map"}
            value={map.id}
            disabled={!!pins.length}
            onChange={(e) => choose(Number(e.target.value))}
          >
            {found.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {m.id}
              </option>
            ))}
          </AtlasSelect>
          <label>
            {ru ? "Подпись метки" : "Pin label"}
            <input
              value={title}
              maxLength={75}
              onChange={(e) => name(e.target.value)}
              placeholder={
                ru
                  ? "Введите подпись и нажмите на карту"
                  : "Enter a label and click the map"
              }
            />
          </label>
          <Pins key={map.id} id={map.id} pins={pins} lang={lang} add={add} />
          <div className={s.row}>
            <label>
              X
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={x}
                onChange={(e) => setX(e.target.value)}
              />
            </label>
            <label>
              Y
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={y}
                onChange={(e) => setY(e.target.value)}
              />
            </label>
            <AtlasButton
              size="sm"
              disabled={
                !x ||
                !y ||
                !(+x >= 0 && +x <= 100 && +y >= 0 && +y <= 100) ||
                pins.length >= 12
              }
              onClick={() => add(+x, +y)}
            >
              {ru ? "Добавить по координатам" : "Add coordinates"}
            </AtlasButton>
          </div>
          <div className={s.row}>
            <AtlasButton
              size="sm"
              disabled={!pins.length}
              onClick={() => change(pins.slice(0, -1))}
            >
              {ru ? "Убрать последнюю" : "Undo pin"}
            </AtlasButton>
            <AtlasButton
              variant="primary"
              disabled={!pins.length}
              onClick={() =>
                insert(
                  "\n\n[" +
                    label(map.name) +
                    "](" +
                    mapLink(lang, map, pins) +
                    ")\n\n",
                )
              }
            >
              {ru ? "Вставить карту" : "Insert map"} · {pins.length}/12
            </AtlasButton>
          </div>
        </>
      ) : (
        <span role="status">
          {failed
            ? ru
              ? "Карты недоступны"
              : "Maps unavailable"
            : all.length
              ? ru
                ? "Не найдено"
                : "No matches"
              : ru
                ? "Загрузка…"
                : "Loading…"}
        </span>
      )}
    </>
  );
}
function TalentEditor({ lang, insert }: Props) {
  const [value, set] = useState(""),
    [status, say] = useState("");
  const ru = lang === "ru";
  const code = value.trim();
  const theme = buildTheme(code);
  const title = theme
    ? ru
      ? theme.classNameRu + " · " + theme.specNameRu
      : theme.className + " · " + theme.specName
    : "";
  const [checked, ready] = useState("");
  useEffect(() => {
    ready("");
    say("");
    if (!code) return;
    if (!theme) {
      say(
        ru ? "Нужна строка экспорта из игры" : "Enter an in-game export string",
      );
      return;
    }
    const c = new AbortController();
    say(ru ? "Проверяем билд…" : "Checking build…");
    inspectBuild(code, lang, c.signal)
      .then(({ data }) => {
        if (!c.signal.aborted) {
          say(data.heroName);
          ready(code);
        }
      })
      .catch(() => {
        if (!c.signal.aborted)
          say(
            ru
              ? "Не удалось прочитать билд. Проверьте код и версию игры."
              : "Check the loadout string and game version.",
          );
      });
    return () => c.abort();
  }, [code, lang, theme, ru]);
  return (
    <>
      <label>
        {ru ? "Код билда Retail" : "Retail build code"}
        <textarea
          rows={3}
          maxLength={700}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <div className={s.row}>
        <AtlasButton
          disabled={!code || checked !== code}
          onClick={() =>
            insert("\n\n[" + title + "](" + buildLink(lang, code) + ")\n\n")
          }
        >
          {ru ? "Вставить билд" : "Insert build"}
        </AtlasButton>
        <span role="status">
          {title} {status}
        </span>
      </div>
    </>
  );
}
function Upload({
  lang,
  insert,
  cover,
  working,
}: {
  cover: (url: string) => void;
  working: (state: boolean) => void;
} & Props) {
  const ru = lang === "ru";
  const [alt, set] = useState("");
  const [active, drag] = useState(false);
  const [mode, choose] = useState(false);
  const [status, say] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 6 * 1024 * 1024
    ) {
      say(
        ru
          ? "Нужен JPG, PNG или WebP до 6 МБ"
          : "Use JPG, PNG or WebP up to 6 MB",
      );
      return;
    }
    working(true);
    say(ru ? "Загрузка…" : "Uploading…");
    try {
      const r = await fetch("/api/wow/articles/images", {
        method: "POST",
        body: file,
      });
      if (!r.ok) throw Error();
      const { url } = await r.json();
      if (mode) cover(url);
      else insert("\n\n![" + label(alt) + "](" + url + ")\n\n");
      say(ru ? "Загружено" : "Uploaded");
    } catch {
      say(
        ru
          ? "Не удалось загрузить изображение. Проверьте файл и вход в аккаунт."
          : "Upload failed. Check the image and session.",
      );
    } finally {
      working(false);
    }
  }
  return (
    <>
      <AtlasSelect
        className={s.select}
        aria-label={ru ? "Куда добавить" : "Destination"}
        value={mode ? "cover" : "body"}
        onChange={(e) => choose(e.target.value === "cover")}
      >
        <option value="body">{ru ? "В текст статьи" : "In the article"}</option>
        <option value="cover">{ru ? "На обложку" : "As cover"}</option>
      </AtlasSelect>
      {!mode && (
        <label>
          {ru ? "Описание изображения" : "Image description"}
          <input
            maxLength={160}
            value={alt}
            onChange={(e) => set(e.target.value)}
          />
        </label>
      )}
      <label
        className={s.drop}
        data-active={active}
        onDragOver={(e) => {
          e.preventDefault();
          drag(true);
        }}
        onDragLeave={() => drag(false)}
        onDrop={(e) => {
          e.preventDefault();
          drag(false);
          if (!e.currentTarget.closest("fieldset:disabled"))
            void upload(e.dataTransfer.files[0]);
        }}
      >
        {ru
          ? "Перетащите изображение или выберите файл"
          : "Drop an image or choose a file"}{" "}
        · JPG, PNG, WebP · 6 MB
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      <span role="status">{status}</span>
    </>
  );
}
export function Insert({
  lang,
  insert,
  cover,
  working,
}: Props & {
  cover: (url: string) => void;
  working: (state: boolean) => void;
}) {
  const ru = lang === "ru";
  const [panel, show] = useState("");
  const props = {
    lang,
    insert: (text: string) => {
      insert(text);
      show("");
    },
  };
  return (
    <div className={s.controls}>
      <div className={s.row}>
        {[
          ["items", "Предмет", "Item"],
          ["spells", "Заклинание", "Spell"],
          ["build", "Билд", "Build"],
          ["map", "Карта", "Map"],
          ["image", "Загрузить фото", "Upload image"],
        ].map(([key, r, e]) => (
          <AtlasButton
            key={key}
            size="sm"
            aria-pressed={panel === key}
            onClick={() => show(panel === key ? "" : key)}
          >
            {ru ? r : e}
          </AtlasButton>
        ))}
      </div>
      {panel === "map" ? (
        <MapEditor {...props} />
      ) : panel === "build" ? (
        <TalentEditor {...props} />
      ) : panel === "image" ? (
        <Upload
          {...props}
          working={working}
          cover={(url) => {
            cover(url);
            show("");
          }}
        />
      ) : panel ? (
        <Search {...props} key={panel} kind={panel} />
      ) : null}
    </div>
  );
}

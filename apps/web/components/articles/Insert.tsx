"use client";
import { useEffect, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { useRequest } from "@/lib/client/useRequest";
import type { Lang } from "@/lib/i18n-paths";
import type { LibraryRecordView } from "@/components/library/libraryRecordView";
import { buildTheme, buildLink, useBuild } from "./Build";
import { Pins, mapLink, type Pin, type Location } from "./Pins";
import { insertCopy } from "./insertCopy";
import s from "./blocks.module.css";

type Props = { lang: Lang; insert: (text: string) => void };
function label(v: string) {
  return v.trim().replace(/[\[\]\\\r\n]/g, " ");
}
function Search({ lang, insert, kind }: { kind: string } & Props) {
  const copy = insertCopy[lang];
  const [q, set] = useState("");
  const [asked, ask] = useState("");
  const typed = q.trim();
  const { data, error } = useRequest<{ records: LibraryRecordView[] }>(
    typed === asked && asked.length > 1
      ? "/api/platform/library/suggest?" +
          new URLSearchParams({ q: asked, lang, dataset: kind, product: "wow" })
      : null,
  );
  useEffect(() => {
    const timer = setTimeout(() => ask(typed), 250);
    return () => clearTimeout(timer);
  }, [typed]);
  const status =
    typed.length < 2
      ? ""
      : error
        ? copy.searchFailed
        : !data
          ? copy.searching
          : data.records.length
            ? ""
            : copy.noMatches;
  return (
    <>
      <label>
        {copy.searchLibrary}
        <input
          type="search"
          maxLength={150}
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <span role="status">{status}</span>
      <div className={s.results}>
        {data?.records.map((row) => (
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
  const copy = insertCopy[lang];
  const { data: all = [], error } = useRequest<Location[]>(
    "/api/wow/articles/maps?lang=" + lang,
  );
  const [q, query] = useState("");
  const [id, choose] = useState(94);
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
        name: title.trim() || copy.point + (pins.length + 1),
      },
    ]);
    name("");
  }
  return (
    <>
      <label>
        {copy.findZone}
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
            aria-label={copy.zoneMap}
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
            {copy.pinLabel}
            <input
              value={title}
              maxLength={75}
              onChange={(e) => name(e.target.value)}
              placeholder={copy.pinHint}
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
              {copy.addPin}
            </AtlasButton>
          </div>
          <div className={s.row}>
            <AtlasButton
              size="sm"
              disabled={!pins.length}
              onClick={() => change(pins.slice(0, -1))}
            >
              {copy.undoPin}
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
              {copy.insertMap} · {pins.length}/12
            </AtlasButton>
          </div>
        </>
      ) : (
        <span role="status">
          {error
            ? copy.mapsFailed
            : all.length
              ? copy.zoneNotFound
              : copy.loading}
        </span>
      )}
    </>
  );
}
function TalentEditor({ lang, insert }: Props) {
  const [value, set] = useState("");
  const copy = insertCopy[lang];
  const code = value.trim();
  const theme = buildTheme(code);
  const title = theme
    ? lang === "ru"
      ? theme.classNameRu + " · " + theme.specNameRu
      : theme.className + " · " + theme.specName
    : "";
  const { result, failed } = useBuild(theme ? code : "", lang);
  const status = !code
    ? ""
    : !theme
      ? copy.needCode
      : failed
        ? copy.badBuild
        : result
          ? result.data.heroName
          : copy.checking;
  return (
    <>
      <label>
        {copy.buildCode}
        <textarea
          rows={3}
          maxLength={700}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <div className={s.row}>
        <AtlasButton
          disabled={!result}
          onClick={() =>
            insert("\n\n[" + title + "](" + buildLink(lang, code) + ")\n\n")
          }
        >
          {copy.insertBuild}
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
  const copy = insertCopy[lang];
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
      say(copy.wrongImage);
      return;
    }
    working(true);
    say(copy.uploading);
    try {
      // eslint-disable-next-line no-restricted-globals -- the body is the file itself, not JSON
      const r = await fetch("/api/wow/articles/images", {
        method: "POST",
        body: file,
      });
      if (!r.ok) throw Error();
      const { url } = await r.json();
      if (mode) cover(url);
      else insert("\n\n![" + label(alt) + "](" + url + ")\n\n");
      say(copy.uploaded);
    } catch {
      say(copy.uploadFailed);
    } finally {
      working(false);
    }
  }
  return (
    <>
      <AtlasSelect
        className={s.select}
        aria-label={copy.destination}
        value={mode ? "cover" : "body"}
        onChange={(e) => choose(e.target.value === "cover")}
      >
        <option value="body">{copy.inArticle}</option>
        <option value="cover">{copy.asCover}</option>
      </AtlasSelect>
      {!mode && (
        <label>
          {copy.imageDescription}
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
        {copy.drop} · JPG, PNG, WebP · 6 MB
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
  const copy = insertCopy[lang];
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
        {(["items", "spells", "build", "map", "image"] as const).map((key) => (
          <AtlasButton
            key={key}
            size="sm"
            aria-pressed={panel === key}
            onClick={() => show(panel === key ? "" : key)}
          >
            {copy.panels[key]}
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

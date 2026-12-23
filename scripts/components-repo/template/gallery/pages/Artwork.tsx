import art from "virtual:art";
import { useState } from "react";
import { AtlasButton, AtlasCopyField, AtlasDialog, AtlasHero, AtlasLinkButton, AtlasPictureFrame, AtlasPlate, AtlasSegmented, atlasPictureFrame, atlasRailFrame } from "../../src";
import { Code } from "../words";

type File = (typeof art.files)[number];
const words = (name: string) => { const text = name.replaceAll("-", " "); return name === "og-card" ? "Link card" : (text[0].toUpperCase() + text.slice(1)).replace("Wowarcana", "WowArcana"); };
/** Drawn in the colour of the text around it: light here. */
const inked = (file: string) => (file.includes("/gildra-") ? "" : undefined);
const parts = (file: string) => { const path = file.split("/"); return { kind: path[0], folder: path.length > 2 ? path[1] : "", name: words(path[path.length - 1].replace(/\.\w+$/, "")) }; };
const small = (file: string) => (/\.(svg|ico)$/.test(file) ? `/art/${file}` : `/thumbs/${file.replace(/\.\w+$/, ".webp")}`);

const order = ["brand", "frames", "panels", "buttons", "ornaments", "crests", "medallions", "timers", "scenes", "characters", "planner", "home", "book"];
const first = ["", "lockups", "raids", "dungeons", "forever"];
const titles: Record<string, string> = { brand: "Logo", characters: "Character pages", planner: "Raid planner", home: "Home page", book: "Character book" };
const kinds = [...new Set(art.files.map((file) => parts(file.file).kind))].sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99);
const sets = kinds.map((kind) => {
  const files = art.files.filter((file) => parts(file.file).kind === kind);
  return { kind, title: titles[kind] ?? words(kind), folders: [...new Set(files.map((file) => parts(file.file).folder))].sort((a, b) => (first.indexOf(a) + 99) % 99 - (first.indexOf(b) + 99) % 99).map((folder) => ({ folder, files: files.filter((file) => parts(file.file).folder === folder) })) };
});
const filters = [{ value: "", label: "All" }, { value: "brand", label: "Logo" }, { value: "frames", label: "Frames" }, { value: "panels", label: "Panels" }];

/** The code that wears a measured frame. */
function wear(file: string) {
  const measure = art.frames[file];
  if (!measure) return `<img src="/art/${file}" alt="" />`;
  const { kind, ...numbers } = measure;
  const value = `{ src: "/art/${file}", ${Object.entries(numbers).map(([key, entry]) => `${key}: ${JSON.stringify(entry)}`).join(", ")} }`;
  if (kind === "plate") return `<AtlasPlate art={${value}}>\n  …\n</AtlasPlate>`;
  return `<AtlasPictureFrame sizes="480px" frame={${kind === "picture" ? "atlasPictureFrame" : "atlasRailFrame"}(${value})}>\n  <img src="/map.webp" alt="" />\n</AtlasPictureFrame>`;
}

function Worn({ file: { file, width, height } }: { file: File }) {
  const measure = art.frames[file], src = `/art/${file}`;
  if (measure?.kind === "plate") return <AtlasPlate art={{ src, ...measure }} scale={.2}><p className="sample">The key block of a page: a boss, a map or a table.</p></AtlasPlate>;
  if (measure) return <AtlasPictureFrame sizes="640px" frame={measure.kind === "picture" ? atlasPictureFrame({ src, ...measure }) : atlasRailFrame({ src, ...measure }, 22)} className="worn"><img src="/art/scenes/hubs/vault.webp" alt="" /></AtlasPictureFrame>;
  return <img className="whole" data-inked={inked(file)} src={src} alt="" width={width} height={height} />;
}

export function Artwork() {
  const [kind, setKind] = useState("");
  const [open, setOpen] = useState<File | null>(null);
  return (
    <>
      <AtlasHero title="Artwork" lede="Frames, panels, ornaments, scenes and the logo of WowArcana. Press one to see it at work." aside={<AtlasSegmented aria-label="Kind" options={filters} value={kind} onValueChange={setKind} />} />
      {sets.filter((set) => !kind || set.kind === kind).map((set) => (
        <section key={set.kind} className="art" aria-labelledby={set.kind}>
          <h2 id={set.kind}>{set.title}</h2>
          {set.folders.map(({ folder, files }) => (
            <div key={folder}>
              {folder ? <h3>{words(folder)}</h3> : null}
              <ul>{files.map((file) => <li key={file.file}><button type="button" onClick={() => setOpen(file)}><img src={small(file.file)} data-inked={inked(file.file)} alt="" loading="lazy" decoding="async" /><span>{parts(file.file).name}</span></button></li>)}</ul>
            </div>
          ))}
        </section>
      ))}
      <AtlasDialog open={Boolean(open)} onClose={() => setOpen(null)} label={open ? parts(open.file).name : "Artwork"}>
        {open ? (
          <div className="sheet">
            <h2>{parts(open.file).name}</h2>
            <Worn file={open} />
            <AtlasCopyField label="Code" lines value={wear(open.file)}><Code text={wear(open.file)} /></AtlasCopyField>
            <div className="row"><AtlasLinkButton variant="primary" href={`/art/${open.file}`} external>Open the file, {open.width} × {open.height}</AtlasLinkButton><AtlasButton variant="ghost" onClick={() => setOpen(null)}>Close</AtlasButton></div>
          </div>
        ) : null}
      </AtlasDialog>
    </>
  );
}

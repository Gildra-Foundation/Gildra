import { AtlasHero, AtlasSection, AtlasSplit, notify } from "../../src";
import { copyText } from "../../src/clipboard";

const colours = [
  { title: "Ground", names: ["bg", "surface", "surface-sunken", "surface-raised", "surface-selected"] },
  { title: "Text", names: ["text-strong", "text", "text-muted", "text-subtle"] },
  { title: "Lines and accent", names: ["line-soft", "line", "accent", "accent-strong"] },
  { title: "Meaning", names: ["positive", "negative", "caution", "info"] },
];
const type = [["hero", "Page title"], ["h2", "Section"], ["h3", "Subsection"], ["title", "Card title"], ["body", "Body and tables"], ["small", "Secondary text"], ["meta", "Unit or caption"]];
const space = [1, 2, 3, 4, 5, 6, 8];
const take = (name: string) => copyText(`var(${name})`).then(() => notify(`var(${name}) copied`), () => notify("The browser refused to copy", { tone: "negative" }));

export function Colours() {
  return (
    <>
      <AtlasHero title="Colours and type" lede="Every value is a CSS variable: override it on :root and the whole kit follows. A press copies its name." />
      <AtlasSection id="colours" title="Colours">
        <div className="palettes">{colours.map((set) => <section key={set.title}><h3>{set.title}</h3><ul>{set.names.map((name) => (
          <li key={name}><button type="button" onClick={() => take(`--atlas-${name}`)}><span style={{ background: `var(--atlas-${name})` }} /><code>--atlas-{name}</code></button></li>
        ))}</ul></section>)}</div>
      </AtlasSection>
      <AtlasSplit weights={[3, 2]}>
        <AtlasSection id="type" title="Type">
          <ul className="type">{type.map(([name, label]) => <li key={name}><span style={{ fontSize: `var(--atlas-text-${name})`, fontFamily: ["hero", "h2", "h3"].includes(name) ? "var(--atlas-font-display)" : undefined }}>{label}</span><code>--atlas-text-{name}</code></li>)}</ul>
        </AtlasSection>
        <AtlasSection id="space" title="Space">
          <ul className="type">{space.map((step) => <li key={step}><span className="bar" style={{ width: `var(--atlas-space-${step})` }} /><code>--atlas-space-{step}</code></li>)}</ul>
        </AtlasSection>
      </AtlasSplit>
    </>
  );
}

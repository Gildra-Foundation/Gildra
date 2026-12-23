import props from "virtual:props";
import { AtlasCopyField, AtlasHero, AtlasPagination, AtlasSection, AtlasTable } from "../../src";
import { all, repository, type Entry } from "../catalogue";
import { Code, Words } from "../words";

/** Props that mean the same everywhere. */
const common: Record<string, string> = { label: "Name for screen readers", locale: "Language of the built-in words", children: "The content", href: "Where it leads", title: "The heading", icon: "A small sign before the text" };

/** One component: the example, its code, the props. */
export function Component({ entry }: { entry: Entry }) {
  const at = all.indexOf(entry), before = all[at - 1], after = all[at + 1];
  const documented = entry.names.filter((name) => props[name]);
  const types = [...new Set(documented.map((name) => props[name].types).filter(Boolean))];
  const { Demo } = entry;
  return (
    <>
      <AtlasHero title={entry.title} lede={<Words text={entry.use} />} />
      <div className="stage"><Demo /></div>
      <AtlasSection id="code" title="Code" aside={props[entry.title] ? <a href={`${repository}/blob/main/src/${props[entry.title].file}`}>Source</a> : null}>
        <AtlasCopyField label="Example" lines value={entry.code}><Code text={entry.code} /></AtlasCopyField>
      </AtlasSection>
      {documented.some((name) => props[name].props.length) ? (
        <AtlasSection id="props" title="Props">
          <div className="stack">
            {documented.filter((name) => props[name].props.length).map((name) => (
              <div key={name} className="props">
                {documented.length > 1 ? <h3>{name}</h3> : null}
                <AtlasTable label={`Props of ${name}`} layout="rows" rows={props[name].props.filter((row) => row.name !== "className")} rowKey={(row) => row.name} columns={[
                  { key: "name", header: "Prop", rowHeader: true, cell: (row) => <code>{row.name}{row.optional ? "" : <b title="Required"> *</b>}</code> },
                  { key: "type", header: "Type", cell: (row) => <code>{row.type}{row.fallback ? <span> = {row.fallback}</span> : null}</code> },
                  { key: "about", header: "What it does", cell: (row) => <Words text={row.about || common[row.name] || ""} /> },
                ]} />
              </div>
            ))}
            {types.length ? <AtlasCopyField label="Types" lines value={types.join("\n\n")}><Code text={types.join("\n\n")} /></AtlasCopyField> : null}
          </div>
        </AtlasSection>
      ) : null}
      <AtlasPagination label="Components" prev={before ? { href: `/${before.slug}/`, label: before.title } : undefined} next={after ? { href: `/${after.slug}/`, label: after.title } : undefined} />
    </>
  );
}

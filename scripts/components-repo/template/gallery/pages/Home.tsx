import { AtlasCopyField, AtlasHero } from "../../src";
import { groups, type Entry } from "../catalogue";
import { Words } from "../words";

const Card = ({ entry: { slug, title, use, Demo } }: { entry: Entry }) => (
  <article className="card">
    <header className="intro"><h3><a href={`/${slug}/`}>{title}</a></h3><p><Words text={use} /></p></header>
    <Demo />
  </article>
);

/** Every component at work, by group. */
export function Home() {
  return (
    <>
      <AtlasHero title="React components for game tools" lede="Tier lists, talent trees, maps, tables and controls of wowarcana.com, ready for your guide or your addon site." />
      <div className="install"><AtlasCopyField label="Install" value="npm install github:Gildra-Foundation/components clsx lucide-react" /></div>
      {groups.map((group) => (
        <section key={group.id} className="group" aria-labelledby={group.id}>
          <h2 id={group.id}>{group.name}</h2>
          {group.entries.filter((entry) => entry.wide).map((entry) => <Card key={entry.slug} entry={entry} />)}
          <div className="columns">{group.entries.filter((entry) => !entry.wide).map((entry) => <Card key={entry.slug} entry={entry} />)}</div>
        </section>
      ))}
    </>
  );
}

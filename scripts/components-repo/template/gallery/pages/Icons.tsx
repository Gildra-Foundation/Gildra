import { useState } from "react";
import { Search } from "lucide-react";
import { AtlasEmpty, AtlasHero, AtlasInput, AtlasSection, notify } from "../../src";
import { copyText } from "../../src/clipboard";
import type { AtlasIconComponent } from "../../src/icons/AtlasIcon";
import * as game from "../../src/icons/game";
import * as sections from "../../src/icons/sections";

const list = (set: Record<string, unknown>) => Object.entries(set).filter(([name]) => name.endsWith("Icon")) as [string, AtlasIconComponent][];
const sets = [{ id: "game", title: "Roles and mechanics", icons: list(game) }, { id: "sections", title: "Places and gear", icons: list(sections) }];

export function Icons() {
  const [query, setQuery] = useState("");
  const shown = sets.map((set) => ({ ...set, icons: set.icons.filter(([name]) => name.toLowerCase().includes(query.trim().toLowerCase())) })).filter((set) => set.icons.length);
  async function take(name: string, set: string) {
    try { await copyText(`import { ${name} } from "@gildra/components/icons/${set}";`); notify("Import copied"); } catch { notify("The browser refused to copy", { tone: "negative" }); }
  }
  return (
    <>
      <AtlasHero title="Icons" lede="Drawn on one 24 px grid with a 1.75 px line. A press copies the import." aside={<AtlasInput type="search" aria-label="Find an icon" placeholder="Find an icon" icon={<Search size={16} />} value={query} onChange={(event) => setQuery(event.target.value)} />} />
      {shown.length ? shown.map((set) => (
        <AtlasSection key={set.id} id={set.id} title={set.title}>
          <ul className="icons">{set.icons.map(([name, Icon]) => <li key={name}><button type="button" onClick={() => take(name, set.id)}><Icon size={24} /><span>{name.replace(/Icon$/, "")}</span></button></li>)}</ul>
        </AtlasSection>
      )) : <AtlasEmpty title="No such icon" />}
    </>
  );
}

import type { ReactNode } from "react";
import { AtlasEmpty, AtlasHero, AtlasLinkButton } from "../src";
import { AtlasValyroScope } from "../src/AtlasValyroScope";
import { all } from "./catalogue";
import { Layout } from "./Layout";
import { Artwork } from "./pages/Artwork";
import { Colours } from "./pages/Colours";
import { Component } from "./pages/Component";
import { Home } from "./pages/Home";
import { Icons } from "./pages/Icons";
import { plain } from "./words";

type Page = { title: string; description: string; body: ReactNode };
const site = "WowArcana Components";

export const routes: Record<string, () => Page> = {
  "/": () => ({ title: `${site}: React components for game tools`, description: "React components for World of Warcraft guides and tools: tier lists, talent trees, maps, tables, item cards, painted frames and icons. Open source, MIT.", body: <Home /> }),
  "/icons/": () => ({ title: `Icons · ${site}`, description: "SVG icons for game guides: roles, mechanics, gear slots and sections, one line and one grid.", body: <Icons /> }),
  "/colours/": () => ({ title: `Colours and type · ${site}`, description: "The CSS variables of the kit: colours, text sizes and spacing.", body: <Colours /> }),
  "/artwork/": () => ({ title: `Artwork · ${site}`, description: "Painted frames, panels, buttons, ornaments, crests, scenes and the logo of WowArcana, with their measures.", body: <Artwork /> }),
  ...Object.fromEntries(all.map((entry) => [`/${entry.slug}/`, () => ({ title: `${entry.title} · ${site}`, description: plain(`${entry.title}: ${entry.use}.`), body: <Component entry={entry} /> })])),
};
export const lost = (): Page => ({ title: `No such page · ${site}`, description: "", body: <><AtlasHero title="No such page" /><AtlasEmpty title="Nothing lives at this address" action={<AtlasLinkButton href="/">All components</AtlasLinkButton>} /></> });

export function App({ path }: { path: string }) {
  return <AtlasValyroScope root locale="en-GB" className="gildra-atlas catalogue"><Layout path={path}>{(routes[path] ?? lost)().body}</Layout></AtlasValyroScope>;
}

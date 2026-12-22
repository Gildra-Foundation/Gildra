import { useState, type CSSProperties, type ReactNode } from "react";
import { Search } from "lucide-react";
import {
  AtlasAnchorNav, AtlasBadge, AtlasBreadcrumbs, AtlasButton, AtlasCard, AtlasChart, AtlasCheckbox, AtlasDialog, AtlasDisclosure, AtlasEmblem,
  AtlasEmpty, AtlasError, AtlasField, AtlasFillGrid, AtlasFrameRail, AtlasFrameShell, AtlasGlide, AtlasGrid, AtlasHero, AtlasInput, AtlasInstanceCard, AtlasInstanceLinks, AtlasLinkButton, AtlasMetaList,
  AtlasMoney, AtlasNotice, AtlasPagination, AtlasPanel, AtlasPictureFrame, AtlasRange, AtlasRelatedLinks, AtlasSection, AtlasSegmented, AtlasSelect,
  AtlasShareButton, AtlasSkeleton, AtlasSplit, AtlasStats, AtlasSwap, AtlasSwitch, AtlasTable, AtlasTabs, AtlasTile, AtlasTimeline,
  AtlasTooltip, AtlasWorkbench, notify, type AtlasFrameKit,
} from "../src";
import { AtlasFrameFooter } from "../src/AtlasFooter";
import { AtlasMotionToggle } from "../src/AtlasMotionToggle";
import { AtlasPageLinks } from "../src/AtlasPageLinks";
import { AtlasValyroSelect } from "../src/AtlasValyroSelect";
import type { AtlasIconComponent } from "../src/icons/AtlasIcon";
import * as gameIcons from "../src/icons/game";
import * as sectionIcons from "../src/icons/sections";

/** A frame is described by the app; here a gradient stands for the painted rails. */
const goldRail: AtlasFrameKit = { kind: "rail", style: {
  "--frame-image": "linear-gradient(135deg, #f0d28a, #7d5420 45%, #e0b45c)", "--frame-slice": "1", "--frame-border": "6px", "--frame-window": "5px",
} as CSSProperties };
/** A plain drawn landscape: the gallery ships no pictures. */
const picture = (hue: number) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="hsl(${hue} 30% 22%)"/><circle cx="118" cy="26" r="11" fill="hsl(${hue} 45% 62%)"/><path d="M0 70 42 34l26 24 22-18 70 44v6H0z" fill="hsl(${hue} 30% 13%)"/></svg>`)}`;

const runs = [
  { name: "North hall", role: "Tank", level: 18, time: "28:41", price: 12_403_50 },
  { name: "Old bridge", role: "Healer", level: 17, time: "31:05", price: 890_00 },
  { name: "Glass garden", role: "Damage", level: 16, time: "26:12", price: 45_210_75 },
  { name: "Salt mine", role: "Damage", level: 15, time: "33:58", price: 7_20 },
];
const roles = [{ value: "All", label: "All" }, { value: "Tank", label: "Tank" }, { value: "Healer", label: "Healer" }, { value: "Damage", label: "Damage" }];

function Demo({ name, children }: { name: string; children: ReactNode }) {
  return <div className="demo"><h3>{name}</h3>{children}</div>;
}

function RunTable({ rows }: { rows: typeof runs }) {
  return <AtlasTable
    label="Runs" rows={rows} rowKey={(run) => run.name}
    columns={[
      { key: "name", header: "Route", rowHeader: true, cell: (run) => <a href="#content">{run.name}</a> },
      { key: "role", header: "Role", cell: (run) => run.role },
      { key: "level", header: "Level", numeric: true, cell: (run) => `+${run.level}` },
      { key: "time", header: "Time", numeric: true, cell: (run) => run.time },
      { key: "price", header: "Cost", numeric: true, cell: (run) => <AtlasMoney value={run.price} locale="en" coins="./coins" /> },
    ]}
  />;
}

function Workbench() {
  const [role, setRole] = useState("All");
  const [query, setQuery] = useState("");
  const rows = runs.filter((run) => (role === "All" || run.role === role) && run.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <AtlasWorkbench width={300} rail={
      <AtlasPanel padding="sm">
        <div className="stack">
          <AtlasField label="Route" htmlFor="route"><AtlasInput id="route" icon={<Search size={16} />} value={query} onChange={(event) => setQuery(event.target.value)} /></AtlasField>
          <AtlasSegmented aria-label="Role" options={roles} value={role} onValueChange={setRole} />
        </div>
      </AtlasPanel>
    }>
      <AtlasSwap swapKey={`${role}/${rows.length}`}>
        {rows.length ? <RunTable rows={rows} /> : <AtlasEmpty title="No route matches" action={<AtlasButton onClick={() => { setRole("All"); setQuery(""); }}>Clear the filters</AtlasButton>} />}
      </AtlasSwap>
    </AtlasWorkbench>
  );
}

function Controls() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(true);
  const [spec, setSpec] = useState("shield");
  const [game, setGame] = useState("Midnight");
  return (
    <AtlasSplit>
      <div className="stack">
        <Demo name="AtlasButton, AtlasLinkButton">
          <div className="row">
            <AtlasButton variant="primary" onClick={() => notify("Build saved")}>Save the build</AtlasButton>
            <AtlasButton onClick={() => setOpen(true)}>Open a dialog</AtlasButton>
            <AtlasLinkButton href="#layout" variant="ghost">To the layouts</AtlasLinkButton>
            <AtlasShareButton title="Gallery" locale="en" />
          </div>
        </Demo>
        <AtlasDialog open={open} onClose={() => setOpen(false)} label="Rename the build">
          <div className="stack sheet">
            <AtlasField label="Name" htmlFor="build"><AtlasInput id="build" defaultValue="North hall" /></AtlasField>
            <div className="row"><AtlasButton variant="primary" onClick={() => setOpen(false)}>Rename</AtlasButton><AtlasButton variant="ghost" onClick={() => setOpen(false)}>Cancel</AtlasButton></div>
          </div>
        </AtlasDialog>
        <Demo name="AtlasGlide">
          <AtlasGlide as="div" mark="[aria-pressed=true]" className="glide" role="group" aria-label="Game version">
            {["Midnight", "Forever", "Mists"].map((name) => <button key={name} type="button" aria-pressed={game === name} onClick={() => setGame(name)}>{name}</button>)}
          </AtlasGlide>
        </Demo>
        <Demo name="AtlasTabs">
          <AtlasTabs label="Difficulty" tabs={[{ id: "normal", label: "Normal", content: <p>Two waves, one interrupt.</p> }, { id: "hard", label: "Hard", content: <p>Three waves, two interrupts.</p> }]} />
        </Demo>
        <Demo name="AtlasTooltip, AtlasBadge">
          <div className="row">
            <AtlasTooltip content="The cast can be stopped" focusable><span>Shadow bolt</span></AtlasTooltip>
            <AtlasBadge tone="accent">New</AtlasBadge><AtlasBadge>Tank</AtlasBadge><AtlasBadge tone="positive">Up</AtlasBadge><AtlasBadge tone="negative">Down</AtlasBadge><AtlasBadge tone="caution">Hard</AtlasBadge>
          </div>
        </Demo>
        <Demo name="AtlasPagination, AtlasPageLinks">
          <AtlasPagination label="Pages" prev={{ href: "#controls", label: "Previous" }} next={{ href: "#controls", label: "Next" }} status="2 of 9" />
          <AtlasPageLinks page={4} pageCount={9} href={() => "#controls"} label="Page numbers" labels={{ previous: "Previous page", next: "Next page", page: (page) => `Page ${page}` }} />
        </Demo>
      </div>
      <div className="stack">
        <Demo name="AtlasField, AtlasInput, AtlasSelect, AtlasValyroSelect">
          <AtlasGrid min={220}>
            <AtlasField label="Character" htmlFor="character" hint="Name and realm"><AtlasInput id="character" placeholder="Aria, Silverport" /></AtlasField>
            <AtlasField label="Key level" htmlFor="level" error="Enter a level from 2 to 30"><AtlasInput id="level" defaultValue="99" inputMode="numeric" /></AtlasField>
            <AtlasField label="Difficulty" htmlFor="difficulty"><AtlasSelect id="difficulty" defaultValue="hard"><option value="normal">Normal</option><option value="hard">Hard</option></AtlasSelect></AtlasField>
            <AtlasField label="Weapon" htmlFor="weapon"><AtlasValyroSelect id="weapon" aria-label="Weapon" value={spec} onValueChange={(value: string) => setSpec(value)} options={[{ value: "shield", label: "Sword and shield" }, { value: "bow", label: "Bow" }, { value: "staff", label: "Staff" }]} /></AtlasField>
          </AtlasGrid>
        </Demo>
        <Demo name="AtlasCheckbox, AtlasSwitch, AtlasRange, AtlasMotionToggle">
          <AtlasCheckbox label="Only timed runs" defaultChecked />
          <AtlasSwitch label="Compare with last week" checked={on} onCheckedChange={setOn} />
          <AtlasRange aria-label="Item level" min={0} max={100} defaultValue={60} />
          <AtlasMotionToggle locale="en" />
        </Demo>
      </div>
    </AtlasSplit>
  );
}

function Icons({ set }: { set: Record<string, unknown> }) {
  const icons = Object.entries(set).filter(([name]) => name.endsWith("Icon")) as [string, AtlasIconComponent][];
  return <ul className="icons">{icons.map(([name, Icon]) => <li key={name}><Icon size={20} /><span>{name.replace(/Icon$/, "")}</span></li>)}</ul>;
}

const colours = ["bg", "surface", "surface-raised", "surface-selected", "text-strong", "text", "text-muted", "text-subtle", "accent", "accent-strong", "line", "positive", "negative", "caution", "info"];

export function Gallery() {
  return (
    <AtlasFrameShell lang="en">
      <AtlasHero title="Components" lede="Every part of the kit with example data."
        breadcrumbs={[{ label: "Gildra", href: "https://github.com/Gildra-Foundation" }, { label: "Components" }]} />
      <AtlasAnchorNav label="Sections" items={[["tool", "Tool"], ["layout", "Layout"], ["content", "Content"], ["controls", "Controls"], ["states", "States"], ["icons", "Icons"], ["colours", "Colours"]].map(([id, label]) => ({ href: `#${id}`, label }))} />

      <AtlasSection id="tool" title="AtlasWorkbench: controls and the answer"><Workbench /></AtlasSection>

      <AtlasSection id="layout" title="Layout">
        <div className="stack">
          <Demo name="AtlasFillGrid: five cards, no empty place">
            <AtlasFillGrid min={300}>{["North hall", "Old bridge", "Glass garden", "Salt mine", "Red tower"].map((title, index) => (
              <AtlasCard key={title} href="#layout" title={title} eyebrow="Route" image={{ src: picture(200 + index * 32), alt: "" }} meta={[{ icon: <gameIcons.TimerIcon size={16} />, label: `${28 + index}:00` }, { icon: <gameIcons.BossIcon size={16} />, label: `${3 + (index % 2)} bosses` }]} />
            ))}</AtlasFillGrid>
          </Demo>
          <Demo name="AtlasPictureFrame, AtlasFrameRail">
            <AtlasGrid min={220} fit>
              <AtlasPictureFrame frame={goldRail} sizes="320px" className="framed"><img src={picture(210)} alt="" /></AtlasPictureFrame>
              <div className="framed"><img src={picture(150)} alt="" /><AtlasFrameRail frame={goldRail} /></div>
            </AtlasGrid>
          </Demo>
          <Demo name="AtlasInstanceCard, AtlasInstanceLinks">
            <AtlasInstanceCard layout="row" href="#layout" title="Red tower" image={picture(12)} accent="#d9a441" frame={goldRail} meta={<span><gameIcons.BossIcon size={15} />4 bosses</span>}>
              <AtlasInstanceLinks ordered columns={2} label="Bosses" items={["Gatekeeper", "Warden", "Twin bells", "Tower keeper"].map((label, index) => ({ href: "#layout", label, art: picture(40 + index * 50) }))} />
            </AtlasInstanceCard>
          </Demo>
          <AtlasSplit weights={[2, 1]}>
            <Demo name="AtlasSplit, AtlasGrid, AtlasPanel">
              <AtlasGrid min={150} fit>{["default", "raised", "highlight"].map((tone) => <AtlasPanel key={tone} padding="sm" tone={tone as "default"}>{tone}</AtlasPanel>)}</AtlasGrid>
            </Demo>
            <Demo name="AtlasDisclosure"><AtlasDisclosure summary="Notes for the second boss"><p>Move the group to the left stair before the third wave.</p></AtlasDisclosure></Demo>
          </AtlasSplit>
        </div>
      </AtlasSection>

      <AtlasSection id="content" title="Content">
        <div className="stack">
          <AtlasSplit weights={[3, 2]}>
            <Demo name="AtlasTable, AtlasMoney"><RunTable rows={runs} /></Demo>
            <Demo name="AtlasChart"><AtlasChart label="Runs by role" unit="%" data={[{ key: "t", label: "Tank", value: 24 }, { key: "h", label: "Healer", value: 21 }, { key: "d", label: "Damage", value: 55 }]} /></Demo>
          </AtlasSplit>
          <AtlasSplit>
            <Demo name="AtlasMetaList"><AtlasMetaList columns={2} items={[{ label: "Zone", value: "Silver coast" }, { label: "Timer", value: "32:00" }, { label: "Group", value: "5 players" }, { label: "Reward", value: "Item level 272" }]} /></Demo>
            <Demo name="AtlasStats, AtlasBreadcrumbs, AtlasEmblem">
              <AtlasBreadcrumbs label="Example trail" structuredData={false} items={[{ label: "Raids", href: "#content" }, { label: "Red tower" }]} />
              <div className="row"><AtlasEmblem size="md"><gameIcons.TankIcon size={24} /></AtlasEmblem><AtlasStats label="Totals" items={[{ value: 8, label: "routes" }, { value: "31:40", label: "average time" }]} /></div>
            </Demo>
          </AtlasSplit>
          <AtlasSplit>
            <Demo name="AtlasTile, ordered steps"><AtlasFillGrid min={240} label="Bosses"><AtlasTile href="#content" index={1} title="Gatekeeper" text="Stop the second cast" /><AtlasTile href="#content" index={2} title="Warden" text="Spread before the wave" /><AtlasTile href="#content" index={3} title="Archivist" text="Save the big cooldowns" /></AtlasFillGrid></Demo>
            <div className="stack">
              <Demo name="AtlasTimeline"><AtlasTimeline entries={[{ id: "may", title: "12 May", children: "Shield Slam deals 5% more damage." }, { id: "april", title: "28 April", children: "The Warden has less health." }]} /></Demo>
              <Demo name="AtlasTile"><AtlasGrid min={220}><AtlasTile href="#icons" icon={<sectionIcons.RaidsIcon size={20} />} title="Raids" text="Bosses and loot" /><AtlasTile href="#icons" icon={<sectionIcons.AuctionIcon size={20} />} title="Auction" text="Prices by realm" /></AtlasGrid></Demo>
              <Demo name="AtlasRelatedLinks"><AtlasRelatedLinks label="Related" links={[{ href: "#content", label: "Talents", icon: <sectionIcons.TalentsIcon size={18} /> }, { href: "#layout", label: "Gear", icon: <sectionIcons.GearIcon size={18} /> }, { href: "#tool", label: "Leaderboard", icon: <sectionIcons.LeaderboardIcon size={18} /> }]} /></Demo>
            </div>
          </AtlasSplit>
        </div>
      </AtlasSection>

      <AtlasSection id="controls" title="Controls"><Controls /></AtlasSection>

      <AtlasSection id="states" title="States">
        <AtlasFillGrid min={300}>
          <Demo name="AtlasEmpty"><AtlasEmpty title="No runs this week" /></Demo>
          <Demo name="AtlasError"><AtlasError title="The list did not load" actions={<AtlasButton>Try again</AtlasButton>} /></Demo>
          <Demo name="AtlasSkeleton"><AtlasSkeleton variant="rows" count={2} label="Loading" /></Demo>
          <Demo name="AtlasNotice"><AtlasNotice tone="caution" title="The realm is offline">Prices are from an hour ago.</AtlasNotice></Demo>
        </AtlasFillGrid>
      </AtlasSection>

      <AtlasSection id="icons" title="Icons">
        <AtlasSplit><Demo name="icons/game"><Icons set={gameIcons} /></Demo><Demo name="icons/sections"><Icons set={sectionIcons} /></Demo></AtlasSplit>
      </AtlasSection>

      <AtlasSection id="colours" title="Colours">
        <ul className="colours">{colours.map((name) => <li key={name}><span style={{ background: `var(--atlas-${name})` }} />{name}</li>)}</ul>
      </AtlasSection>

      <AtlasFrameFooter locale="en" brand="Gildra components" links={<a href="https://github.com/Gildra-Foundation/components">Source</a>} legal="MIT licence. Not affiliated with Blizzard Entertainment." />
    </AtlasFrameShell>
  );
}

import Image from "next/image";
import { AtlasSection } from "@/components/atlas";
import { AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasPanel } from "@gildra/atlas-ui/AtlasPanel";
import { pageGlyphs } from "@/components/platform/navigation/SiteGlyphs";
import { ForeverFrame } from "@/components/wow/forever/ForeverFrame";
import {
  ForeverChips, ForeverCrest, ForeverCrests, ForeverEmpty, ForeverFilters, ForeverHero, ForeverIcon, ForeverLevel, ForeverList, ForeverListRow,
  ForeverPager, ForeverRow, ForeverRows, ForeverSearch, ForeverSelect, ForeverSkeleton, ForeverStack, ForeverTabs,
} from "@/components/wow/forever/shared";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { classColors } from "@/lib/atlas/dataPalette";
import { assertGalleryEnabled } from "@/lib/blocks/gallery";
import { classIcon } from "@/lib/games/wow/assets";

export const metadata = { title: "Forever kit — WowArcana dev", robots: { index: false, follow: false } };
// The dev flag is read per request (GILDRA_DEV_GALLERY), not baked in at build time.
export const dynamic = "force-dynamic";

const self = "/dev/forever";

/**
 * Dev-only gallery of the shared Forever parts (components/wow/forever/shared, contract in
 * docs/forever/DESIGN.md): every part in its main states on the section's own data.
 */
export default function ForeverGallery() {
  assertGalleryEnabled();
  const warrior = foreverClasses.find(entry => entry.slug === "warrior")!;
  const Guide = pageGlyphs.guide, Meta = pageGlyphs.meta, Library = pageGlyphs.library;
  return <ForeverFrame lang="en" page="classes">
    <ForeverHero lang="en" trail={[{ label: "Classes", href: "/wow/forever/classes" }, { label: warrior.name.en }]}
      eyebrow="Tank · Damage" crest={<Image src={classIcon(warrior.icon)!} alt="" width={64} height={64} />}
      title={warrior.name.en} lede={warrior.description.en}
      stats={[{ value: 3, label: "Talent trees" }, { value: 60, label: "Max level" }]}
      actions={<AtlasLinkButton href={self}>Talent calculator</AtlasLinkButton>} />

    <AtlasSection id="filters" title="Filters, tabs, chips, paging">
      <ForeverTabs label="Record types" tabs={[{ href: `${self}?type=item`, label: "Items", current: true, count: 21214 }, { href: `${self}?type=spell`, label: "Spells" }, { href: `${self}?type=npc`, label: "NPCs" }, { href: `${self}?type=quest`, label: "Quests" }, { href: `${self}?type=recipe`, label: "Recipes" }]} />
      <ForeverStack>
      <AtlasPanel>
        <ForeverFilters lang="en" action={self} reset={self} hidden={{ type: "item" }}
          search={<ForeverSearch name="q" label="Search items" placeholder="Sword, potion, ore…" />}>
          <ForeverSelect name="quality" label="Quality" options={[{ value: "", label: "Any" }, { value: 2, label: "Uncommon" }, { value: 3, label: "Rare" }, { value: 4, label: "Epic" }]} />
          <ForeverLevel name="minLevel" label="Min. level" />
          <ForeverLevel name="maxLevel" label="Max. level" />
        </ForeverFilters>
        <ForeverChips label="Class" chips={foreverClasses.slice(0, 6).map((entry, index) => ({ href: `${self}?class=${entry.slug}`, label: entry.name.en, icon: classIcon(entry.icon)!, active: index === 0 }))} />
        <ForeverList label="Classes">
          {foreverClasses.slice(0, 4).map(entry => <ForeverListRow key={entry.slug} href={self} icon={<ForeverIcon src={classIcon(entry.icon)!} size={44} />} title={entry.name.en} note={entry.description.en} values={<><span>Level 10</span><span>3 trees</span></>} />)}
        </ForeverList>
        <ForeverPager lang="en" label="Items" page={2} pages={443} prev={`${self}?page=1`} next={`${self}?page=3`} />
      </AtlasPanel>
      <AtlasPanel>
        <ForeverFilters lang="en" action={self}>
          <ForeverSelect name="class" label="Class" options={[{ value: "", label: "All classes" }, ...foreverClasses.map(entry => ({ value: entry.slug, label: entry.name.en }))]} />
        </ForeverFilters>
      </AtlasPanel>
      </ForeverStack>
    </AtlasSection>

    <AtlasSection id="cards" title="Rows, crests">
      <ForeverStack>
      <ForeverCrests label="Classes" count={foreverClasses.length}>
        {foreverClasses.map(entry => <ForeverCrest key={entry.slug} href={self} icon={classIcon(entry.icon)!} label={entry.name.en} color={classColors[entry.slug]} />)}
      </ForeverCrests>
      <ForeverRows label="Tools">
        <ForeverRow href={self} sign={<Guide />} title="Class changes" note="Abilities and talents compared" />
        <ForeverRow href={self} sign={<Meta />} title="Tier lists" note="Classes for leveling and dungeons" />
        <ForeverRow href={self} sign={<Library />} title="Library" note="Items, spells, NPCs and quests" aside="21 214" />
      </ForeverRows>
      </ForeverStack>
    </AtlasSection>

    <AtlasSection id="states" title="States">
      <ForeverStack>
      <AtlasPanel><ForeverEmpty lang="en" reset={self} /></AtlasPanel>
      <AtlasPanel><ForeverSkeleton lang="en" count={3} /></AtlasPanel>
      </ForeverStack>
    </AtlasSection>
  </ForeverFrame>;
}

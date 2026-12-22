import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { AtlasSplit } from "@gildra/atlas-ui/AtlasSplit";
import { AuctionIcon, TalentsIcon, TierListIcon } from "@gildra/atlas-ui/icons/sections";
import { AtlasSection } from "@/components/atlas";
import { pageGlyphs } from "@/components/platform/navigation/SiteGlyphs";
import { foreverRealms, type NavigationLink } from "@/components/platform/navigation/navigationMap";
import { classColors } from "@/lib/atlas/dataPalette";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { foreverAuctionUrl } from "@/lib/env";
import { FOREVER_TYPES } from "@/lib/forever/database/contract";
import { professions } from "@/lib/forever/guides/professions";
import { classIcon } from "@/lib/games/wow/assets";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverFrame } from "./ForeverFrame";
import { ForeverNewDungeonCards, ReturningDungeonLinks } from "./InstanceCards";
import { foreverCopy } from "./foreverCopy";
import { libraryCopy } from "./library/libraryCopy";
import { professionIcon } from "./professions/kit";
import { RaidCards } from "./raids/RaidCards";
import { ForeverCrest, ForeverCrests, ForeverHero, ForeverRow, ForeverStack } from "./shared";
import styles from "./foreverHome.module.css";

const page = (href: string): NavigationLink => {
  const link = foreverRealms.flatMap(realm => realm.groups.flatMap(group => group.links)).find(entry => entry.href === href);
  if (!link) throw new Error(`Missing Forever page: ${href}`);
  return link;
};
/** Tools of the class chapter: their names and one-line notes are the menu's. */
const classTools = [
  { link: page("/wow/forever/talent-calc"), Sign: TalentsIcon },
  { link: page("/wow/forever/changes"), Sign: pageGlyphs.guide },
  { link: page("/wow/forever/tier-lists"), Sign: TierListIcon },
];

export function ForeverHome({ lang }: { lang: Lang }) {
  const copy = foreverCopy[lang];
  const more = (href: string, label: string) => <Link href={p(lang, href)} prefetch={false} className={styles.more}>{label}<ArrowRight aria-hidden="true" /></Link>;
  const { dungeons, classes, raids, crafts, library } = copy.chapters;
  return <ForeverFrame lang={lang} page="hub">
    <ForeverHero lang={lang} trail={[]} title={copy.title} lede={copy.lede} />

    <AtlasSection id="dungeons" title={dungeons.title} aside={more("/wow/forever/dungeons", dungeons.more)}>
      <ForeverStack gap="wide">
        <ForeverNewDungeonCards lang={lang} />
        <div>
          <h3 className={styles.subtitle}>{copy.returning}</h3>
          <ReturningDungeonLinks lang={lang} label={copy.returning} />
        </div>
      </ForeverStack>
    </AtlasSection>

    <AtlasSection id="raids" title={raids.title} aside={more("/wow/forever/raids", raids.more)}>
      <RaidCards lang={lang} />
    </AtlasSection>

    <AtlasSection id="classes" title={classes.title} aside={more("/wow/forever/classes", classes.more)}>
      <ForeverStack>
        <ForeverCrests label={classes.title} count={foreverClasses.length}>
          {foreverClasses.map(entry => <ForeverCrest key={entry.slug} href={p(lang, `/wow/forever/classes/${entry.slug}`)} icon={classIcon(entry.icon)!} label={entry.name[lang]} color={classColors[entry.slug]} />)}
        </ForeverCrests>
        <AtlasFillGrid as="ul" min={240} label={copy.tools}>
          {classTools.map(({ link, Sign }) => <ForeverRow key={link.href} href={p(lang, link.href)} sign={<Sign />} title={link.label[lang]} note={link.note?.[lang]} />)}
          {foreverAuctionUrl() ? <ForeverRow href={p(lang, "/wow/forever/auction")} sign={<AuctionIcon />} title={copy.auction.title} note={copy.auction.note} /> : null}
        </AtlasFillGrid>
      </ForeverStack>
    </AtlasSection>

    <AtlasSplit>
      <AtlasSection id="crafts" title={crafts.title} aside={more("/wow/forever/professions", crafts.more)}>
        <ul className={styles.links}>
          {professions.map(entry => <li key={entry.slug}><Link href={p(lang, `/wow/forever/professions/${entry.slug}`)} prefetch={false}>
            <Image src={professionIcon(entry.icon)} alt="" width={28} height={28} unoptimized loading="lazy" />{entry.name[lang]}
          </Link></li>)}
        </ul>
      </AtlasSection>
      <AtlasSection id="library" title={library.title} aside={more("/wow/forever/library", library.more)}>
        <ul className={styles.links}>
          {FOREVER_TYPES.map(type => <li key={type}><Link href={`${p(lang, "/wow/forever/library")}?type=${type}`} prefetch={false}>{libraryCopy[lang].types[type]}</Link></li>)}
        </ul>
      </AtlasSection>
    </AtlasSplit>
  </ForeverFrame>;
}

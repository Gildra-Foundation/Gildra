import { CatalogEmblem } from '../shared/CatalogEmblem';
import plate from '../shared/catalogPlate.module.css';
import { treesOf } from '../classes/classParts';
import type { ClassSlug } from '@/lib/data/wow/foreverClasses';
import hall from "../shared/forever.module.css";
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ClassLinkButton } from '@/components/wow/shared/ClassLinkButton';
import { Network } from 'lucide-react';
import { AtlasBadge } from '@gildra/atlas-ui/AtlasBadge';
import { AtlasSection } from '@/components/atlas';
import { tierStyle } from '@/components/blocks/wow/tierWorkspace/tierVisuals';
import { classColors } from '@/lib/atlas/dataPalette';
import { tierData as data } from '@/lib/forever/guides/tiers';
import { foreverCalculatorPath } from '@/lib/forever/talents/links';
import { classIcon } from '@/lib/games/wow/assets';
import { p, type Lang } from '@/lib/i18n-paths';
import { pairedAlternates } from '@/lib/seo/metadata';
import { ForeverFrame } from '../ForeverFrame';
import { ForeverEmpty, ForeverHero, ForeverStack, ForeverTabs, foreverPanelStyles } from '../shared';
import { PersonalRanking } from './PersonalRanking';
import { copy, names } from './tierListsCopy';
import styles from './tierLists.module.css';

const TIERS = ['S', 'A', 'B', 'C'] as const;

function boardArt(slug: ClassSlug, lang: Lang, board: string) {
  const trees = treesOf(slug, lang);
  const healing = board === 'dungeon-healing-forecast' && trees.find(tree => tree.roles.includes('healer'));
  return (healing || trees[0]).art;
}

export function tierMetadata(lang: Lang): Metadata { return { title: `${copy[lang].title} — WowArcana`, description: copy[lang].lede, alternates: pairedAlternates(lang, '/wow/forever/tier-lists') }; }

/** /wow/forever/tier-lists: the boards as tabs, tier rows with the letter in the tier's colour, each class with its crest and one reason. */
export function TierListsPage({ lang, mode, classSlug }: { lang: Lang; mode?: string; classSlug?: string }) {
  const c = copy[lang];
  const board = data.boards.find(b => b.id === mode) ?? data.boards[0];
  const selected = classSlug && names[classSlug] ? classSlug : '';
  const entries = board.entries.filter(e => !selected || e.classSlug === selected);
  const base = p(lang, '/wow/forever/tier-lists');
  return <ForeverFrame lang={lang} className={hall.catalog} page="tierLists">
    <ForeverHero lang={lang} trail={[{ label: c.crumb }]} title={c.title} lede={c.lede} />
    <AtlasSection id="ranking">
      {/* A tab keeps the chosen class only where the other board ranks it. */}
      <ForeverTabs label={c.mode} tabs={data.boards.map(b => ({ href: `${base}?mode=${b.id}${selected && b.entries.some(e => e.classSlug === selected) ? `&class=${selected}` : ''}#ranking`, label: b.title[lang], current: b.id === board.id }))} />
      <div className={`${plate.plate} ${styles.ranking}`}>
        <ForeverStack gap="wide">
          <div className={styles.head}>
            <p className={styles.context}>{board.context[lang]}</p>
            <span className={styles.marks}>
              {selected ? <Link className={foreverPanelStyles.link} href={`${base}?mode=${board.id}#ranking`} prefetch={false}>{c.all}</Link> : null}
              <AtlasBadge tone={board.isForecast ? 'caution' : 'neutral'}>{board.isForecast ? c.forecast : c.opinion}</AtlasBadge>
            </span>
          </div>
          {entries.length ? <div className={styles.board} data-forever-cascade="">{TIERS.filter(tier => entries.some(e => e.tier === tier)).map(tier => <section key={tier} className={styles.tierRow} style={tierStyle(tier)} aria-labelledby={`tier-${tier}`}>
            <h3 className={styles.tierBadge} id={`tier-${tier}`}><span className={styles.srOnly}>{c.tierOf(tier)}: </span><span className={styles.tierLetter} aria-hidden="true">{tier}</span><span className={styles.tierLabel}>{c.tiers[tier]}</span></h3>
            <ul className={styles.entries}>
              {entries.filter(e => e.tier === tier).map(e => <li key={e.classSlug} className={`${plate.plate} ${styles.entry}`} style={{ '--class-color': classColors[e.classSlug as keyof typeof classColors] } as CSSProperties}>
                <CatalogEmblem icon={classIcon(names[e.classSlug].icon)!} size={40} art={boardArt(e.classSlug as ClassSlug, lang, board.id)} />
                <div className={styles.entryText}>
                  <h4><Link href={p(lang, `/wow/forever/classes/${e.classSlug}`)} prefetch={false}>{names[e.classSlug][lang]}</Link></h4>
                  <p>{e.rationale[lang]}</p>
                </div>
                <ClassLinkButton size="sm" icon={<Network aria-hidden="true" />} className={`${styles.talents} ${plate.action}`} href={foreverCalculatorPath(lang, e.classSlug)} prefetch={false}><span aria-hidden="true">{c.talents}</span><span className="sr-only">{c.talentsOf(names[e.classSlug][lang])}</span></ClassLinkButton>
              </li>)}
            </ul>
          </section>)}</div> : <ForeverEmpty lang={lang} reset={`${base}?mode=${board.id}#ranking`} />}
        </ForeverStack>
      </div>
    </AtlasSection>
    <AtlasSection id="mine" title={c.personal}>
      <PersonalRanking lang={lang} title={board.title[lang]} items={board.entries.map(e => ({ id: e.classSlug, name: names[e.classSlug][lang], image: classIcon(names[e.classSlug].icon)!, note: e.rationale[lang] }))} placement={Object.fromEntries(TIERS.map(tier => [tier, board.entries.filter(e => e.tier === tier).map(e => e.classSlug)]))} />
    </AtlasSection>
  </ForeverFrame>;
}

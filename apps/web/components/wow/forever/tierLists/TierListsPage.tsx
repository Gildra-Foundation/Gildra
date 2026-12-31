import type { CSSProperties } from 'react';
import clsx from 'clsx';
import Image from 'next/image';
import Link from 'next/link';
import { AtlasBadge } from '@gildra/atlas-ui/AtlasBadge';
import { AtlasSection } from '@/components/atlas';
import { tierStyle } from '@/components/blocks/wow/tierWorkspace/tierVisuals';
import { classColors } from '@/lib/atlas/dataPalette';
import { tierData as data } from '@/lib/forever/guides/tiers';
import { foreverCalculatorPath } from '@/lib/forever/talents/links';
import { classIcon } from '@/lib/games/wow/assets';
import { p, type Lang } from '@/lib/i18n-paths';
import { ForeverFrame } from '../ForeverFrame';
import { ForeverEmpty, ForeverHero, ForeverTabs, foreverLink } from '../shared';
import { PersonalRanking } from './PersonalRanking';
import { copy, names } from './tierListsCopy';
import { plateStyle } from '../../shared/frames/paintedFrames';
import plate from '@gildra/atlas-ui/AtlasPlate.module.css';
import { AtlasHidden } from '@gildra/atlas-ui/AtlasHidden';
import styles from './tierLists.module.css';

const TIERS = ['S', 'A', 'B', 'C'] as const;

/** /wow/forever/tier-lists: the boards as tabs, tier rows with the letter in the tier's colour, each class with its crest and one reason. */
export function TierListsPage({ lang, mode, classSlug }: { lang: Lang; mode?: string; classSlug?: string }) {
  const c = copy[lang];
  const board = data.boards.find(b => b.id === mode) ?? data.boards[0];
  const selected = classSlug && names[classSlug] ? classSlug : '';
  const entries = board.entries.filter(e => !selected || e.classSlug === selected);
  const base = p(lang, '/wow/forever/tier-lists');
  return <ForeverFrame lang={lang} page="tierLists">
    <ForeverHero lang={lang} trail={[{ label: c.crumb }]} title={c.title} lede={c.lede} />
    {/* A tab keeps the chosen class only where the other board ranks it. */}
    <ForeverTabs label={c.mode} tabs={data.boards.map(b => ({ href: `${base}?mode=${b.id}${selected && b.entries.some(e => e.classSlug === selected) ? `&class=${selected}` : ''}#ranking`, label: b.title[lang], current: b.id === board.id }))} />
    <AtlasSection id="ranking" title={board.title[lang]} aside={board.isForecast ? <AtlasBadge tone="caution">{c.forecast}</AtlasBadge> : undefined}>
      <p className={styles.context}>{board.context[lang]}{selected ? <> <Link className={foreverLink} href={`${base}?mode=${board.id}#ranking`} prefetch={false}>{c.all}</Link></> : null}</p>
      {entries.length ? <div className={clsx(plate.plate, styles.board)} style={plateStyle('tier-lists')}>{TIERS.filter(tier => entries.some(e => e.tier === tier)).map(tier => <section key={tier} className={styles.tier} style={tierStyle(tier)} aria-labelledby={`tier-${tier}`}>
        <h3 id={`tier-${tier}`}><AtlasHidden>{c.tierOf(tier)}: </AtlasHidden><b aria-hidden="true">{tier}</b><AtlasHidden>{c.tiers[tier]}</AtlasHidden></h3>
        <ul>{entries.filter(e => e.tier === tier).map(e => <li key={e.classSlug} style={{ '--class-color': classColors[e.classSlug as keyof typeof classColors] } as CSSProperties}>
          <Image src={classIcon(names[e.classSlug].icon)!} alt="" width={40} height={40} unoptimized />
          <div>
            <h4><Link href={p(lang, `/wow/forever/classes/${e.classSlug}`)} prefetch={false}>{names[e.classSlug][lang]}</Link></h4>
            <p>{e.rationale[lang]}</p>
          </div>
          <Link className={foreverLink} href={foreverCalculatorPath(lang, e.classSlug)} prefetch={false} aria-label={c.talentsOf(names[e.classSlug][lang])}>{c.talents}</Link>
        </li>)}</ul>
      </section>)}</div> : <ForeverEmpty lang={lang} reset={`${base}?mode=${board.id}#ranking`} />}
    </AtlasSection>
    <AtlasSection id="mine" title={c.personal}>
      <PersonalRanking key={board.id} mode={board.id} lang={lang} title={board.title[lang]} items={board.entries.map(e => ({ id: e.classSlug, name: names[e.classSlug][lang], image: classIcon(names[e.classSlug].icon)!, note: e.rationale[lang] }))} placement={Object.fromEntries(TIERS.map(tier => [tier, board.entries.filter(e => e.tier === tier).map(e => e.classSlug)]))} />
    </AtlasSection>
  </ForeverFrame>;
}

import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AtlasFillGrid } from '@gildra/atlas-ui/AtlasFillGrid';
import { AtlasLinkButton } from '@gildra/atlas-ui/AtlasButton';
import { ArticlesIcon, TalentsIcon, TierListIcon } from '@gildra/atlas-ui/icons/sections';
import { AtlasSection } from '@/components/atlas';
import { foreverRealms } from '@/components/platform/navigation/navigationMap';
import { classColors } from '@/lib/atlas/dataPalette';
import { classChangeIconUrl, classHighlights, classesSnapshot as snapshot, foreverClasses, type ClassChange, type ChangeQuery, type ForeverClass } from '@/lib/data/wow/foreverClasses';
import { foreverCalculatorPath } from '@/lib/forever/talents/links';
import { classIcon } from '@/lib/games/wow/assets';
import { p, type Lang } from '@/lib/i18n-paths';
import { ForeverFrame } from '../ForeverFrame';
import { ForeverChips, ForeverCrest, ForeverCrests, ForeverHero, ForeverIcon, ForeverRow, ForeverRows, foreverLink } from '../shared';
import { ClassChanges } from './ClassChanges';
import { ClassRoleFilter } from './ClassRoleFilter';
import { ComparisonCredit, RoleBadges, rolesOf, treesOf } from './classParts';
import { changesHref } from './query';
import { classesCopy } from './classesCopy';
import styles from './classes.module.css';

const rows = snapshot.records as ClassChange[];
const classTone = (c: ForeverClass) => ({ '--class-color': classColors[c.slug] }) as CSSProperties;
const menuLink = (href: string) => foreverRealms.flatMap(realm => realm.groups.flatMap(group => group.links)).find(link => link.href === href)!;
/** Where a class leads next: the names and one-line notes are the menu's. */
const tools = [
  { link: menuLink('/wow/forever/talent-calc'), Sign: TalentsIcon },
  { link: menuLink('/wow/forever/changes'), Sign: ArticlesIcon },
  { link: menuLink('/wow/forever/tier-lists'), Sign: TierListIcon },
];

function Trees({ c, lang }: { c: ForeverClass; lang: Lang }) {
  return <ul className={styles.trees} aria-label={classesCopy[lang].treesOf(c.name[lang])}>
    {treesOf(c.slug, lang).map(tree => <li key={tree.id} data-roles={tree.roles.join(' ')}>
      <Link href={tree.href} prefetch={false}>
        <Image src={tree.icon} alt="" width={32} height={32} unoptimized />
        <strong>{tree.name}</strong>
        <RoleBadges roles={tree.roles} lang={lang} />
      </Link>
    </li>)}
  </ul>;
}

/** /wow/forever/classes: nine classes, each with its trees, their roles and the ways to talents and changes. */
export function ForeverClassesPage({ lang }: { lang: Lang }) {
  const t = classesCopy[lang];
  return <ForeverFrame lang={lang} page="classes">
    <ForeverHero lang={lang} trail={[{ label: t.classes }]} title={t.classes} lede={t.classLede}
      actions={<ClassRoleFilter target="forever-roster" label={t.roleFilter} labels={t.filters} />} />
    <AtlasSection id="classes">
      <ul className={styles.roster} id="forever-roster" data-role-filter="all">
        {foreverClasses.map(c => {
          const page = p(lang, `/wow/forever/classes/${c.slug}`);
          return <li key={c.slug} className={styles.classCard} style={classTone(c)} aria-labelledby={`${c.slug}-name`}>
            <h2 id={`${c.slug}-name`}><Link href={page} prefetch={false}>
              <Image src={classIcon(c.icon)!} width={40} height={40} alt="" unoptimized />{c.name[lang]}<ArrowRight aria-hidden="true" />
            </Link></h2>
            <Trees c={c} lang={lang} />
            <p className={styles.classLinks}>
              <Link href={foreverCalculatorPath(lang, c.slug)} prefetch={false}>{t.calculator}</Link>
              <Link href={`${page}#changes`} prefetch={false}>{t.classChanges}</Link>
            </p>
          </li>;
        })}
      </ul>
    </AtlasSection>
    <AtlasSection id="tools" title={t.tools}>
      <ForeverRows label={t.tools}>
        {tools.map(({ link, Sign }) => <ForeverRow key={link.href} href={p(lang, link.href)} sign={<Sign size={20} />} title={link.label[lang]} note={link.note?.[lang]} />)}
      </ForeverRows>
    </AtlasSection>
  </ForeverFrame>;
}

/** /wow/forever/classes/<class>: the three trees, what the class does differently in combat, its changes from Classic. */
export function ForeverClassPage({ lang, c, query }: { lang: Lang; c: ForeverClass; query: ChangeQuery }) {
  const t = classesCopy[lang];
  const page = p(lang, `/wow/forever/classes/${c.slug}`);
  return <ForeverFrame lang={lang} page="classes">
    <div style={classTone(c)}>
      <ForeverHero lang={lang} className={styles.classHero} trail={[{ label: t.classes, href: p(lang, '/wow/forever/classes') }, { label: c.name[lang] }]}
        eyebrow={rolesOf(c.slug).map(role => t.roles[role]).join(' · ')}
        crest={<Image src={classIcon(c.icon)!} alt="" width={64} height={64} priority />}
        title={c.name[lang]} lede={c.description[lang]} />
    </div>
    <AtlasSection id="talents" title={t.talents}
      aside={<AtlasLinkButton icon={<TalentsIcon />} prefetch={false} href={foreverCalculatorPath(lang, c.slug)}>{t.calculator}</AtlasLinkButton>}>
      <div className={styles.treeRow}><Trees c={c} lang={lang} /></div>
    </AtlasSection>
    <AtlasSection id="combat" title={t.highlights}>
      <AtlasFillGrid as="ul" min={400} max={2} gap="lg">{classHighlights[c.slug].map(h => {
        const change = rows.find(row => row.classSlug === c.slug && row.kind === 'talent' && row.name.en === h.talent);
        const name = change?.name[lang] ?? h.talent;
        const icon = classChangeIconUrl(change?.icon);
        return <div key={h.talent} className={styles.highlight}>
          {icon ? <ForeverIcon src={icon} size={40} /> : null}
          <div>
            <h3><a href={changesHref(page, { q: name })}>{name}</a></h3>
            <p>{h.text[lang]}</p>
          </div>
        </div>;
      })}</AtlasFillGrid>
    </AtlasSection>
    <AtlasSection id="changes" title={t.classChanges}>
      <ClassChanges lang={lang} classSlug={c.slug} query={query} action={`/wow/forever/classes/${c.slug}`} />
      <ComparisonCredit lang={lang} />
    </AtlasSection>
    <AtlasSection id="classes" title={t.classes}>
      <ForeverCrests label={t.classes} count={foreverClasses.length}>
        {foreverClasses.map(entry => <ForeverCrest key={entry.slug} href={p(lang, `/wow/forever/classes/${entry.slug}`)} icon={classIcon(entry.icon)!} label={entry.name[lang]} color={classColors[entry.slug]} current={entry.slug === c.slug} />)}
      </ForeverCrests>
    </AtlasSection>
  </ForeverFrame>;
}

/** /wow/forever/changes: the same list for any class — the class is picked with its crest. */
export function ForeverChangesPage({ lang, c, query }: { lang: Lang; c: ForeverClass; query: ChangeQuery }) {
  const t = classesCopy[lang];
  const base = p(lang, '/wow/forever/changes');
  return <ForeverFrame lang={lang} page="changes">
    <ForeverHero lang={lang} trail={[{ label: t.changes }]} title={t.changes} lede={t.lede} />
    <ForeverChips label={t.class} chips={foreverClasses.map(entry => ({ href: changesHref(base, query, entry.slug), label: entry.name[lang], icon: classIcon(entry.icon)!, active: entry.slug === c.slug }))} />
    <AtlasSection id="changes" title={c.name[lang]}
      aside={<Link className={foreverLink} href={p(lang, `/wow/forever/classes/${c.slug}`)} prefetch={false}>{t.aboutClass}<ArrowRight aria-hidden="true" /></Link>}>
      <ClassChanges lang={lang} classSlug={c.slug} query={query} action="/wow/forever/changes" chooseClass />
      <ComparisonCredit lang={lang} />
    </AtlasSection>
  </ForeverFrame>;
}

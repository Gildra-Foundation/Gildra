import Image from "next/image";
import { notFound } from "next/navigation";
import { AtlasSection } from "@/components/atlas";
import { AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasDisclosure } from "@gildra/atlas-ui/AtlasDisclosure";
import { ForeverFrame } from "@/components/wow/forever/ForeverFrame";
import { ForeverChips, ForeverHero, ForeverRow, ForeverRows, ForeverStack } from "@/components/wow/forever/shared";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { foreverTalents, talentClass } from "@/lib/forever/talents/data";
import { decodeBuild } from "@/lib/forever/talents/engine";
import { foreverCalculatorPath, foreverTalentSpellPath } from "@/lib/forever/talents/links";
import { classIcon } from "@/lib/games/wow/assets";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverCalculator } from "./ForeverCalculator";
import { talentCopy } from "./talentCopy";
import styles from "./talents.module.css";

/** The classes that have trees, in the order of the section's roster (the hub, the class pages). */
const classes = foreverClasses.filter(entry => talentClass(entry.slug));

/** /wow/forever/talent-calc: choose a class. */
export function ForeverTalentsIndex({ lang }: { lang: Lang }) {
  const t = talentCopy[lang];
  return <ForeverFrame lang={lang} page="talents">
    <ForeverHero lang={lang} trail={[{ label: t.title }]} title={t.title} lede={t.lede} />
    <AtlasSection title={t.classes}>
      <ForeverRows label={t.classes}>
        {classes.map(entry => <ForeverRow key={entry.slug} href={foreverCalculatorPath(lang, entry.slug)} icon={classIcon(entry.icon)!}
          title={entry.name[lang]} note={talentClass(entry.slug)!.trees.map(tree => tree.name[lang]).join(" · ")} />)}
      </ForeverRows>
    </AtlasSection>
  </ForeverFrame>;
}

/** /wow/forever/talent-calc/<class>: the three trees, the build in the address. */
export function ForeverTalentsClass({ lang, slug, token }: { lang: Lang; slug: string; token?: string | string[] }) {
  const cls = talentClass(slug), entry = classes.find(item => item.slug === slug);
  if (!cls || !entry) notFound();
  const t = talentCopy[lang], parsed = decodeBuild(cls, foreverTalents.snapshot, Array.isArray(token) ? "invalid" : token);
  return <ForeverFrame lang={lang} page="talents">
    <ForeverHero lang={lang} trail={[{ label: t.title, href: foreverCalculatorPath(lang) }, { label: cls.name[lang] }]}
      crest={<Image src={classIcon(entry.icon)!} alt="" width={64} height={64} />}
      title={t.classTitle(cls.name[lang])}
      actions={<AtlasLinkButton href={p(lang, `/wow/forever/classes/${cls.slug}`)}>{t.aboutClass}</AtlasLinkButton>} />
    <AtlasSection>
      <ForeverStack>
        <ForeverChips label={t.classes} chips={classes.map(item => ({
          href: foreverCalculatorPath(lang, item.slug), label: item.name[lang], icon: classIcon(item.icon)!, active: item.slug === cls.slug,
        }))} />
        <div data-forever-calculator={cls.slug}>
          <ForeverCalculator key={cls.slug} cls={cls} snapshot={foreverTalents.snapshot} lang={lang} initial={parsed.build} initialError={parsed.error} />
        </div>
      </ForeverStack>
    </AtlasSection>
    <AtlasSection id="talents" title={t.list}>
      {cls.trees.map(tree => <AtlasDisclosure key={tree.id} summary={tree.name[lang]}>
        <ul className={styles.list}>{tree.nodes.map(node => <li key={node.id}>
          <a href={foreverTalentSpellPath(lang, node.rankSpellIds[node.maxRanks - 1], node.maxRanks > 1 ? node.maxRanks : undefined)}>{node.name[lang]}</a> <small>{t.ranks(node.maxRanks)}</small>
          <p>{node.descriptions[lang][node.maxRanks - 1]}</p>
        </li>)}</ul>
      </AtlasDisclosure>)}
    </AtlasSection>
  </ForeverFrame>;
}

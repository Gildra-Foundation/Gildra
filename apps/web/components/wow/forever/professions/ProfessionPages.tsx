import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AtlasSplit } from '@gildra/atlas-ui/AtlasSplit';
import { AtlasTable } from '@gildra/atlas-ui/AtlasTable';
import { AtlasCheckbox, AtlasSection } from '@/components/atlas';
import { itemQualityColors } from '@/lib/atlas/dataPalette';
import { foreverItemPath } from '@/lib/forever/guides/links';
import { professions, professionBySlug, filterRecipes, pageNumber, type RecipeFilters, type Profession, type Recipe } from '@/lib/forever/guides/professions';
import { gearName, trainerName, trainerPlace } from '@/lib/forever/guides/professionNames';
import { p, type Lang } from '@/lib/i18n-paths';
import { ForeverFrame } from '../ForeverFrame';
import { ForeverEmpty, ForeverFilters, ForeverHero, ForeverIcon, ForeverLevel, ForeverList, ForeverListRow, ForeverPager, ForeverRow, ForeverRows, ForeverSearch, ForeverSelect, sharedCopy } from '../shared';
import { copy, summaries, specializations } from './copy';
import { professionIcon } from './kit';
import { RecipeMaterials } from './RecipeMaterials';
import styles from './professions.module.css';

const root = '/wow/forever/professions';
const path = (lang: Lang, slug = '') => p(lang, `${root}${slug ? `/${slug}` : ''}`);
/** Recipes on one page of a profession: a phone scrolls a page of the list, not the whole craft. */
const PAGE = 25;

/** An item of a recipe: its record and its name in the quality colour. */
function itemLook(profession: Profession, id: number) {
  const item = profession.items[id];
  return { item, style: { color: itemQualityColors[item.quality as keyof typeof itemQualityColors]?.text } };
}

/** /wow/forever/professions: the twelve professions by kind, each with what it makes and how many recipes it has. */
export function ProfessionsHome({ lang }: { lang: Lang }) {
  const c = copy[lang];
  return <ForeverFrame lang={lang} page="professions">
    <ForeverHero lang={lang} trail={[{ label: c.crumb }]} title={c.title} lede={c.lede} />
    {(['crafting', 'gathering', 'secondary'] as const).map(kind => <AtlasSection key={kind} id={kind} title={c.kinds[kind]}>
      <ForeverRows label={c.kinds[kind]} min={300}>
        {professions.filter(pr => pr.kind === kind).map(pr => <ForeverRow key={pr.slug} href={path(lang, pr.slug)} icon={professionIcon(pr.icon)}
          title={pr.name[lang]} note={summaries[pr.slug][lang]} aside={c.recipeCount(pr.recipes.length)} />)}
      </ForeverRows>
    </AtlasSection>)}
  </ForeverFrame>;
}

/** Where a recipe comes from, in the words of the «Learn from» filter. */
function recipeSource(recipe: Recipe, lang: Lang) {
  const c = copy[lang];
  return [recipe.auto ? c.automatic : null, recipe.trainers.length ? c.trainer : null, recipe.sourceItems.length ? c.recipe : null].filter(Boolean).join(' · ');
}

export function ProfessionPage({ lang, slug, filters }: { lang: Lang; slug: string; filters: RecipeFilters }) {
  const prof = professionBySlug(slug);
  if (!prof) notFound();
  const c = copy[lang];
  const found = filterRecipes(prof, filters);
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const page = pageNumber(filters.page, found.length, PAGE);
  const recipes = found.slice((page - 1) * PAGE, page * PAGE);
  const list = `${path(lang, slug)}#recipes`;
  const pageHref = (n: number) => {
    const q = new URLSearchParams();
    for (const key of ['q', 'source', 'skill', 'camp', 'fresh'] as const) if (filters[key]) q.set(key, filters[key]!);
    if (n > 1) q.set('page', String(n));
    return `${path(lang, slug)}${q.size ? `?${q}` : ''}#recipes`;
  };
  const filtered = Boolean(filters.q || filters.skill || filters.fresh || (filters.source && filters.source !== 'all') || (filters.camp && filters.camp !== 'all'));
  const fresh = prof.recipes.filter(recipe => recipe.new).length;
  return <ForeverFrame lang={lang} page="professions">
    <ForeverHero lang={lang} trail={[{ label: c.crumb, href: path(lang) }, { label: prof.name[lang] }]} eyebrow={c.kinds[prof.kind]}
      crest={<Image src={professionIcon(prof.icon)} alt="" width={64} height={64} unoptimized priority />}
      title={prof.name[lang]} lede={summaries[slug][lang]}
      stats={[{ value: prof.recipes.length, label: c.recipes }, ...(fresh ? [{ value: fresh, label: c.fresh }] : [])]} />
    <AtlasSection id="recipes" title={c.recipes}>
      <ForeverFilters inline lang={lang} action={list} submit={c.find} reset={filtered ? list : undefined}
        search={<ForeverSearch name="q" label={c.search} placeholder={c.hint} defaultValue={filters.q ?? ''} />}>
        <ForeverLevel name="skill" label={c.skill} max={prof.maxSkill} defaultValue={filters.skill ?? ''} />
        <ForeverSelect name="source" label={c.source} defaultValue={filters.source ?? 'all'}
          options={[{ value: 'all', label: c.all }, { value: 'trainer', label: c.trainer }, { value: 'recipe', label: c.recipe }, { value: 'automatic', label: c.automatic }]} />
        <ForeverSelect name="camp" label={c.camp} defaultValue={filters.camp ?? 'all'} options={[{ value: 'all', label: c.any }, { value: 'yes', label: c.onlyCamp }]} />
        <div className={styles.check}><AtlasCheckbox name="fresh" value="yes" defaultChecked={filters.fresh === 'yes'} label={c.fresh} /></div>
      </ForeverFilters>
      {recipes.length ? <AtlasTable layout="rows" className={styles.recipes} label={c.recipes} rows={recipes} rowKey={recipe => String(recipe.id)} columns={[
        { key: 'name', header: c.recipeName, rowHeader: true, cell: recipe => <Link className={styles.name} href={path(lang, `${slug}/${recipe.id}`)} prefetch={false}>
          <Image src={professionIcon(recipe.icon)} alt="" width={36} height={36} unoptimized loading="lazy" /><span>{recipe.name[lang]}{recipe.new ? <> <small>{c.freshShort}</small></> : null}</span></Link> },
        { key: 'skill', header: c.skillShort, numeric: true, cell: recipe => recipe.requiredSkill ?? '—' },
        { key: 'reagents', header: c.materials, className: styles.reagentsCell, cell: recipe => <ul className={styles.reagents}>{recipe.reagents.map(reagent => <li key={reagent.id}>
          <Link href={foreverItemPath(reagent.id, lang)} prefetch={false}><Image src={professionIcon(prof.items[reagent.id].icon)} alt="" width={20} height={20} unoptimized loading="lazy" />{reagent.quantity} × {prof.items[reagent.id].name[lang]}</Link></li>)}</ul> },
        { key: 'source', header: c.source, className: styles.sourceCell, cell: recipe => recipeSource(recipe, lang) || '—' },
      ]} /> : <ForeverEmpty lang={lang}>{filtered ? sharedCopy[lang].emptyText : undefined}</ForeverEmpty>}
      <ForeverPager lang={lang} label={c.recipes} page={page} pages={pages} prev={page > 1 ? pageHref(page - 1) : undefined} next={page < pages ? pageHref(page + 1) : undefined} />
    </AtlasSection>
    <AtlasSplit className={styles.about} weights={prof.trainers.length ? [1, 2] : undefined}>
      <AtlasSection id="ranks" title={c.ranks}>
        <dl className={styles.facts}>{prof.ranks.map((rank, index) => <div key={rank.name}><dt>{c.rankNames[rank.name as keyof typeof c.rankNames]}</dt><dd>{index ? prof.ranks[index - 1].maxSkill : 1}–{rank.maxSkill}</dd></div>)}</dl>
        {specializations[slug] ? <><h3 className={styles.sub}>{c.specializations}</h3><p className={styles.text}>{specializations[slug][lang]}</p></> : null}
      </AtlasSection>
      {prof.trainers.length > 0 && <AtlasSection id="trainers" title={c.trainers}>
        <ul className={styles.trainers}>{prof.trainers.map(trainer => <li key={trainer.id}>
          <strong>{trainerName(trainer, lang)}</strong><span>{trainerPlace(trainer, lang)}</span><small>{trainer.faction === 'Alliance' ? c.alliance : trainer.faction === 'Horde' ? c.horde : c.neutral}</small>
        </li>)}</ul>
      </AtlasSection>}
    </AtlasSplit>
  </ForeverFrame>;
}

export function RecipePage({ lang, slug, recipeId }: { lang: Lang; slug: string; recipeId: string }) {
  const prof = professionBySlug(slug);
  const recipe = prof?.recipes.find(r => String(r.id) === recipeId);
  if (!prof || !recipe) notFound();
  const c = copy[lang];
  const output = recipe.output ? { ...itemLook(prof, recipe.output.id), id: recipe.output.id, amount: recipe.output.quantityRange ? recipe.output.quantityRange.join('–') : recipe.output.quantity } : null;
  const stats = [{ value: recipe.requiredSkill, label: c.required }, { value: recipe.yellow, label: c.yellow }, { value: recipe.grey, label: c.grey }]
    .filter((stat): stat is { value: number; label: string } => stat.value !== null);
  const learned = recipe.auto || recipe.trainers.length > 0 || recipe.sourceItems.length > 0;
  return <ForeverFrame lang={lang} page="professions">
    <ForeverHero lang={lang} trail={[{ label: c.crumb, href: path(lang) }, { label: prof.name[lang], href: path(lang, slug) }, { label: recipe.name[lang] }]}
      eyebrow={recipe.new ? `${prof.name[lang]} · ${c.fresh}` : prof.name[lang]}
      crest={<Image src={professionIcon(recipe.icon)} alt="" width={64} height={64} unoptimized priority />}
      title={recipe.name[lang]} stats={stats.length ? stats : undefined} />
    <AtlasSplit weights={output || learned ? [3, 2] : undefined}>
      <AtlasSection id="materials" title={c.materials}>
        <RecipeMaterials lang={lang} reagents={recipe.reagents.map(reagent => {
          const { item } = itemLook(prof, reagent.id);
          return { id: reagent.id, quantity: reagent.quantity, name: item.name[lang], icon: professionIcon(item.icon), quality: item.quality, href: foreverItemPath(reagent.id, lang) };
        })} />
        {recipe.tools.length > 0 || recipe.station ? <dl className={styles.facts}>
          {recipe.tools.length > 0 && <div><dt>{c.tools}</dt><dd>{recipe.tools.map(tool => gearName(tool, lang)).join(', ')}</dd></div>}
          {recipe.station && <div><dt>{c.station}</dt><dd>{gearName(recipe.station, lang)}</dd></div>}
        </dl> : null}
      </AtlasSection>
      {output || learned ? <div>
        {output && <AtlasSection id="output" title={c.output}>
          <ForeverList label={c.output}>
            <ForeverListRow href={foreverItemPath(output.id, lang)} icon={<ForeverIcon src={professionIcon(output.item.icon)} size={40} />}
              title={<span style={output.style}>{output.item.name[lang]}</span>} values={`× ${output.amount}`} />
          </ForeverList>
        </AtlasSection>}
        {learned && <AtlasSection id="learn" title={c.acquisition}>
          <ForeverList label={c.acquisition}>
            {recipe.auto ? <ForeverListRow title={c.automatic} /> : null}
            {recipe.trainers.map(name => {
              const trainer = prof.trainers.find(entry => entry.name === name);
              return <ForeverListRow key={name} title={trainer ? trainerName(trainer, lang) : name} note={trainer && trainerPlace(trainer, lang)} values={c.trainer} />;
            })}
            {recipe.sourceItems.map(id => {
              const source = itemLook(prof, id);
              return <ForeverListRow key={id} href={foreverItemPath(id, lang)} icon={<ForeverIcon src={professionIcon(source.item.icon)} size={36} />}
                title={<span style={source.style}>{source.item.name[lang]}</span>} values={c.recipe} />;
            })}
          </ForeverList>
        </AtlasSection>}
      </div> : null}
    </AtlasSplit>
  </ForeverFrame>;
}

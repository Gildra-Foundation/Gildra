'use client';
import { useState } from 'react';
import { AtlasInput } from '@gildra/atlas-ui/AtlasField';
import { AtlasSection } from '@gildra/atlas-ui/AtlasSection';
import { itemQualityColors } from '@/lib/atlas/dataPalette';
import { ForeverList, ForeverListRow } from '../shared/ForeverCards';
import { ForeverIcon } from '../shared/ForeverIcon';
import { copy } from './copy';
import styles from './professions.module.css';

type RecipeReagent = { id: number; quantity: number; name: string; icon: string; quality: number; href: string };

/** Reagents of a recipe for any number of crafts: the name in the quality colour, the amount to bring. */
export function RecipeMaterials({ reagents, lang }: { reagents: RecipeReagent[]; lang: 'en' | 'ru' }) {
  const [value, setValue] = useState('1');
  const crafts = /^\d{1,3}$/.test(value) ? Math.max(1, Math.min(999, Number(value))) : 1;
  const c = copy[lang];
  return <AtlasSection id="materials" title={c.materials} aside={<label className={styles.crafts}>{c.crafts}
    <AtlasInput type="number" inputMode="numeric" min={1} max={999} value={value} onChange={event => setValue(event.target.value)} onBlur={() => setValue(String(crafts))} />
  </label>}>
    <div aria-live="polite" aria-atomic="true">
      <ForeverList label={c.materials}>
        {reagents.map(reagent => <ForeverListRow key={reagent.id} href={reagent.href} icon={<ForeverIcon src={reagent.icon} size={36} />}
          title={<span style={{ color: itemQualityColors[reagent.quality as keyof typeof itemQualityColors]?.text }}>{reagent.name}</span>}
          values={`× ${reagent.quantity * crafts}`} />)}
      </ForeverList>
    </div>
  </AtlasSection>;
}

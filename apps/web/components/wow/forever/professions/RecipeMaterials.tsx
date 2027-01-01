'use client';
import { useState, type ReactNode } from 'react';
import { AtlasInput } from '@gildra/atlas-ui/AtlasField';
import { useStored } from '@/lib/client/stored';
import { AtlasSplit } from '@gildra/atlas-ui/AtlasSplit';
import { batchQuantity, craftCount } from './batch';
import { AtlasSection } from '@gildra/atlas-ui/AtlasSection';
import { itemQualityColors } from '@/lib/atlas/dataPalette';
import { ForeverList, ForeverListRow } from '../shared/ForeverCards';
import { ForeverIcon } from '../shared/ForeverIcon';
import { copy } from './copy';
import styles from './professions.module.css';

type RecipeItem = { id: number; quantity: number; name: string; icon: string; quality: number; href: string };

/** Both sides of the recipe always describe the same batch. */
export function RecipeMaterials({ recipeId, reagents, output, tools, learning, lang }: {
  recipeId: number;
  reagents: RecipeItem[];
  output: (RecipeItem & { quantityRange: number[] | null }) | null;
  tools: ReactNode;
  learning: ReactNode;
  lang: 'en' | 'ru';
}) {
  const [saved, save] = useStored(`gildra:forever:crafts:${recipeId}`, raw => craftCount(raw ?? '') ?? 1, 'session');
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? String(saved);
  const crafts = craftCount(value);
  const c = copy[lang];
  function row(item: RecipeItem, size: number) {
    return <ForeverListRow key={item.id} href={item.href} icon={<ForeverIcon src={item.icon} size={size} />}
      title={<span style={{ color: itemQualityColors[item.quality as keyof typeof itemQualityColors]?.text }}>{item.name}</span>}
      values={<span aria-live="polite" aria-atomic="true">{crafts === null ? '—' : `× ${batchQuantity(item, crafts)}`}</span>} />;
  }
  return <AtlasSplit weights={output || learning ? [3, 2] : undefined}>
    <div>
      <AtlasSection id="materials" title={c.materials} aside={<label className={styles.crafts}>{c.crafts}
        <AtlasInput type="number" inputMode="numeric" min={1} max={999} required value={value}
          aria-invalid={crafts === null} aria-describedby={crafts === null ? 'craft-error' : undefined}
          onChange={event => {
            const next = event.target.value;
            setDraft(next);
            const count = craftCount(next);
            if (count !== null) save(String(count));
          }}
          onBlur={() => { if (crafts !== null) setDraft(null); }} />
      </label>}>
        {crafts === null && <p id="craft-error" role="alert" className={styles.text}>{c.craftError}</p>}
        <ForeverList label={c.materials}>{reagents.map(item => row(item, 36))}</ForeverList>
      </AtlasSection>
      {tools}
    </div>
    {output || learning ? <div className={styles.side}>
      {output && <AtlasSection id="output" title={c.output}>
        <ForeverList label={c.output}>{row(output, 40)}</ForeverList>
      </AtlasSection>}
      {learning}
    </div> : null}
  </AtlasSplit>;
}

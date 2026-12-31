'use client';
import { Suspense, lazy, useState } from 'react';
import { ListOrdered } from 'lucide-react';
import type { TierListProps } from '@gildra/atlas-ui/valyro-ui/gaming/TierList';
import { AtlasButton } from '@gildra/atlas-ui/AtlasButton';
import { ForeverSkeleton } from '../shared/ForeverStates';
import { useMediaQuery } from '@/lib/client/useMediaQuery';
import { useStored } from '@/lib/client/stored';
import { readRankingDraft } from './rankingDraft';
import { copy } from './tierListsCopy';
import styles from './tierLists.module.css';

const Board = lazy(() => import('@gildra/atlas-ui/AtlasTierBoard').then(m => ({ default: m.AtlasTierBoard })));

/** The reader's own order: the board (drag, copy as text) is loaded when asked for. */
export function PersonalRanking({ mode, lang, items, placement, title }: { mode: string; lang: 'en' | 'ru'; items: TierListProps['items']; placement: NonNullable<TierListProps['defaultValue']>; title: string }) {
  const [opened, setOpened] = useState(false);
  const [draft, save] = useStored(`gildra:forever:ranking:${mode}`, readRankingDraft, 'session');
  const touch = useMediaQuery('(pointer: coarse)');
  const c = copy[lang];
  if (!opened) return <div className={styles.personal}>
    <p>{c.personalText}</p>
    <AtlasButton icon={<ListOrdered aria-hidden="true" />} onClick={() => setOpened(true)}>{c.personalStart}</AtlasButton>
  </div>;
  return <Suspense fallback={<ForeverSkeleton lang={lang} variant="rows" count={4} />}>
    <Board className={styles.editable} labels={touch ? { hint: c.drag } : undefined} key={title} locale={lang} title={title} items={items} tiers={['S', 'A', 'B', 'C'].map(id => ({ id, label: id }))} value={draft ?? placement} onValueChange={next => save(JSON.stringify(next))} defaultMode="edit" exportName="forever-personal-ranking" />
    {draft && <AtlasButton onClick={() => save(null)}>{c.personalReset}</AtlasButton>}
  </Suspense>;
}

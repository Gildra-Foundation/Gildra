import { changeStatuses, type ChangeQuery } from '@/lib/data/wow/foreverClasses';
export function readChangeQuery(params: Record<string, string | string[] | undefined>): ChangeQuery {
  const one = (key: string) => typeof params[key] === 'string' ? params[key] as string : '';
  const status = changeStatuses.find(value => value === one('status')) ?? '';
  return { kind: ['talent', 'spellbook'].includes(one('kind')) ? one('kind') : '', status, q: one('q').slice(0, 200), page: one('page') };
}

/** A class change keeps the applied filters, but starts the new list on its first page. */
export function changesHref(base: string, query: ChangeQuery, classSlug?: string, page = 1) {
  const search = new URLSearchParams();
  if (classSlug) search.set('class', classSlug);
  for (const key of ['kind', 'status', 'q'] as const) if (query[key]) search.set(key, query[key]!);
  if (page > 1) search.set('page', String(page));
  return `${base}${search.size ? `?${search}` : ''}#changes`;
}

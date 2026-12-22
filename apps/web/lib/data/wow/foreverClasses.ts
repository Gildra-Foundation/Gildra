import 'server-only';
import changes from '@/data/wow/forever/classes/changes.json';
import { withRussianName } from '@/data/wow/forever/classes/names';
export * from '@/data/wow/forever/classes/model';
export * from '@/data/wow/forever/classes/roster';
export * from '@/data/wow/forever/classes/highlights';
export * from '@/data/wow/forever/classes/diff';
export const classesSnapshot = { ...changes, records: changes.records.map(withRussianName) };
export { default as classTrees } from '@/data/wow/forever/classes/trees.json';

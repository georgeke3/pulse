// Future has two groups. Quests look ahead (things to do, build, buy, plan); Sparks are what inspires him (ideas, images, words).
// The curator still works with four finer categories (meta.cat), each with its own job (public/curator/direction.js).
import type { Item } from './items';

export type Cat = 'plan' | 'idea' | 'inspiration' | 'want';
export type Group = 'q' | 's';
export const GROUPS: { k: Group; label: string; cat: Cat }[] = [{ k: 'q', label: 'Quests', cat: 'plan' }, { k: 's', label: 'Sparks', cat: 'inspiration' }];
export const catOf = (i: Item): Cat | null => {
  const c = i.meta?.cat;
  if (c === 'plan' || c === 'idea' || c === 'inspiration' || c === 'want') return c;
  return typeof i.meta?.when === 'string' && i.meta.when ? 'plan' : null;
};
export const groupOf = (i: Item): Group => { const c = catOf(i); return c === 'plan' || c === 'want' ? 'q' : 's'; };
/** Moving to the other group sets its main category; staying keeps the finer one. */
export const catFor = (i: Item | undefined, g: Group): Cat => (i && catOf(i) && groupOf(i) === g ? catOf(i)! : GROUPS.find(x => x.k === g)!.cat);

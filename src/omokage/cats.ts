// Future's four categories. A capsule or a loose pin carries meta.cat; dated ones count as plans until sorted. Everything else
// that is not in a category is "unsorted". Each category has its own job for the curator (public/curator/direction.js).
import type { Item } from './items';

export type Cat = 'plan' | 'idea' | 'inspiration' | 'want';
export const CATS: { k: Cat; label: string; hue: string }[] = [
  { k: 'plan', label: 'Plans', hue: '#F7F1E5' },
  { k: 'idea', label: 'Ideas', hue: '#EFE3D2' },
  { k: 'inspiration', label: 'Inspiration', hue: '#DDE5F0' },
  { k: 'want', label: 'Wants', hue: '#E6EAD9' },
];
export const catOf = (i: Item): Cat | null => {
  const c = i.meta?.cat;
  if (c === 'plan' || c === 'idea' || c === 'inspiration' || c === 'want') return c;
  return typeof i.meta?.when === 'string' && i.meta.when ? 'plan' : null;
};

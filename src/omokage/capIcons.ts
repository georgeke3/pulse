// A capsule's painted icon (meta.icon is an asset name) and the tint of the group it belongs to.
import type { Item } from './items';
import { groupOf, type Group } from './cats';

const ART = import.meta.glob(['./assets/cat-*.png', './assets/ic-*.png', './assets/dr-legs-c.png'], { eager: true, import: 'default' }) as Record<string, string>;
const BY = new Map(Object.entries(ART).map(([p, u]) => [p.slice(p.lastIndexOf('/') + 1, -4), u]));
export const artUrl = (name: string) => BY.get(name) ?? BY.get('cat-anchor')!;

/** Offered when picking one; the gloomy ones (pain, grief…) stay with the circles they were painted for. */
export const CAP_ICONS = ['cat-win', 'cat-creative', 'cat-learning', 'cat-journaling', 'cat-nucleus', 'cat-anchor', 'cat-home', 'cat-finances', 'cat-weather', 'cat-boundary', 'cat-fun', 'cat-work', 'cat-tech', 'cat-admin', 'cat-deadlines', 'cat-sleep', 'cat-nap', 'cat-walk', 'cat-movement', 'cat-health', 'cat-care', 'cat-family', 'cat-friends', 'cat-social', 'cat-solitude', 'cat-meditation', 'cat-presence', 'cat-nourishment', 'cat-overflow', 'cat-reset', 'cat-waiting', 'cat-commute', 'cat-baseline',
  'ic-vacation', 'ic-gifts', 'ic-creative-flow', 'ic-clarity', 'ic-deep-focus', 'ic-novelty', 'ic-small-joy', 'ic-watching', 'ic-laugh', 'ic-music', 'ic-sunlight', 'ic-playfulness', 'ic-dunking', 'ic-jumping', 'ic-explosiveness', 'ic-heavy-strength', 'ic-cardio', 'ic-exercise', 'ic-mobility', 'ic-recharged', 'ic-gratitude', 'ic-appreciation', 'ic-giving', 'ic-connection', 'ic-stillness', 'ic-sensory-rest', 'ic-ease', 'ic-comfort-food', 'ic-decisions', 'ic-public-places', 'ic-social-hosting', 'ic-boundaries-restored', 'ic-existential-crisis'].filter(n => BY.has(n));

/** The first icon nobody is using, starting from a spot that depends on the id, so it is the same on every device. */
export const freeIcon = (id: string, used: Iterable<string>): string => {
  const u = new Set(used); let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let k = 0; k < CAP_ICONS.length; k++) { const n = CAP_ICONS[(h + k) % CAP_ICONS.length]; if (!u.has(n)) return n; }
  return CAP_ICONS[h % CAP_ICONS.length];
};
export const iconOf = (c: Item): string => (typeof c.meta?.icon === 'string' && BY.has(c.meta.icon) ? c.meta.icon : freeIcon(c.id, []));
export const PAPER: Record<Group, string> = { q: 'radial-gradient(circle at 35% 28%, #fff, #F6EDDC)', s: 'radial-gradient(circle at 35% 28%, #fff, #DFE8F3)' };
export const paperOf = (c: Item) => PAPER[groupOf(c)];

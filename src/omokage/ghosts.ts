/* Ghost Pokémon matched to the shape of an evening's pulse. A quiet easter egg: most evenings
   land on one, some don't. Matching is exact on the shape (rotations and flips count as the same),
   with a single close-match allowance when exactly one ghost is one step away. */
export interface Ghost { dex: number; name: string; shape: string; key: number[]; tier: 'common' | 'uncommon' | 'rare' | 'legendary'; per: number | null }
export interface GhostMatch { ghost: Ghost; exact: boolean }
const T = { c: 'common', u: 'uncommon', r: 'rare', l: 'legendary' } as const;
// dex, name, shape name, relative levels (lowest answer = 0), tier, about 1 in N evenings
const RAW: [number, string, string, string, keyof typeof T, number | null][] = [
  [710, "Pumpkaboo", "Lone dip", '0111111111', 'c', 15],
  [92, "Gastly", "Round", '0000000000', 'c', 33],
  [353, "Shuppet", "Pinch", '0101111111', 'c', 49],
  [607, "Litwick", "Lone spike", '0000000001', 'c', 45],
  [680, "Doublade", "Wide pair", '0111011111', 'c', 58],
  [708, "Phantump", "Notch", '0010111111', 'c', 47],
  [709, "Trevenant", "Tripod", '0110110111', 'c', 71],
  [711, "Gourgeist", "Spread pair", '0110111111', 'c', 40],
  [769, "Sandygast", "Twin peaks", '0000000011', 'c', 171],
  [429, "Mismagius", "Rumple", '0010011011', 'c', 97],
  [425, "Drifloon", "Pebble", '0011011111', 'c', 51],
  [562, "Yamask", "Comet", '0101101111', 'c', 59],
  [10233, "Hisuian Typhlosion", "Thistle", '0010110011', 'c', 93],
  [770, "Palossand", "Ember", '0000001011', 'c', 94],
  [608, "Lampent", "Lantern", '0000001001', 'c', 113],
  [593, "Jellicent", "Petal", '0001111111', 'c', 117],
  [720, "Hoopa", "Harbour", '0001001001', 'c', 118],
  [426, "Drifblim", "Kite", '0001101111', 'u', 119],
  [864, "Cursola", "Tidepool", '0001001101', 'u', 69],
  [987, "Flutter Mane", "Cinder", '0010101101', 'u', 127],
  [10125, "Sensu Oricorio", "Sparrow", '0010110111', 'u', 83],
  [778, "Mimikyu", "Ripple", '0000010011', 'u', 85],
  [478, "Froslass", "Fern", '0000010001', 'u', 116],
  [681, "Aegislash", "Anchor", '0001001011', 'u', 120],
  [10156, "Dawn Wings Necrozma", "Meadow", '0010101111', 'u', 124],
  [94, "Gengar", "Quill", '0011111111', 'u', 50],
  [10115, "Alolan Marowak", "Drift", '0010010011', 'u', 127],
  [792, "Lunala", "Marrow", '0111101111', 'u', 133],
  [354, "Banette", "Spindle", '0010011111', 'u', 145],
  [802, "Marshadow", "Wisp", '0000101111', 'u', 153],
  [302, "Sableye", "Bracken", '0000000101', 'u', 177],
  [867, "Runerigus", "Flint", '0011101111', 'u', 87],
  [10238, "Hisuian Zorua", "Moth", '0001011111', 'u', 90],
  [355, "Duskull", "Ridge", '0111112111', 'u', 160],
  [623, "Golurk", "Dune", '0111121112', 'u', 342],
  [1025, "Pecharunt", "Sloe", '0111011112', 'u', 668],
  [200, "Misdreavus", "Burr", '0111122121', 'u', 968],
  [971, "Greavard", "Pebble", '0111111112', 'u', 156],
  [292, "Shedinja", "Comet", '0111211211', 'u', 489],
  [479, "Rotom", "Star", '0101010101', 'r', 2128],
  [10173, "Galarian Corsola", "Lichen", '0001000111', 'r', 542],
  [563, "Cofagrigus", "Heron", '0011100111', 'r', 1083],
  [356, "Dusclops", "Cairn", '0001100011', 'r', 1724],
  [10239, "Hisuian Zoroark", "Thistle", '0101210122', 'r', 150000],
  [937, "Ceruledge", "Ember", '0101012221', 'r', 300000],
  [609, "Chandelure", "Lantern", '0112121211', 'r', 2586],
  [1013, "Sinistcha", "Petal", '0111221021', 'r', 6818],
  [972, "Houndstone", "Harbour", '0012111212', 'r', 7143],
  [622, "Golett", "Kite", '0111112022', 'r', 7143],
  [592, "Frillish", "Tidepool", '0102012112', 'r', 8571],
  [979, "Annihilape", "Cinder", '0012021112', 'r', 10000],
  [724, "Decidueye", "Sparrow", '0111212102', 'r', 10345],
  [1012, "Poltchageist", "Ripple", '0111021022', 'r', 12500],
  [946, "Bramblin", "Fern", '0011122211', 'r', 14286],
  [10179, "Galarian Yamask", "Anchor", '0010112122', 'r', 17647],
  [477, "Dusknoir", "Meadow", '0012112012', 'r', 20000],
  [93, "Haunter", "Quill", '0111202121', 'r', 20000],
  [679, "Honedge", "Lightning rod", '0000000003', 'l', null],
  [442, "Spiritomb", "Sinkhole", '0333333333', 'l', null],
  [806, "Blacephalon", "Spark star", '0303030303', 'l', null],
  [487, "Giratina", "Cliff", '0000033333', 'l', null],
  [897, "Spectrier", "Tide", '0123012321', 'l', null],
  [781, "Dhelmise", "Twin towers", '0000300003', 'l', null],
];
export const GHOSTS: Ghost[] = RAW.map(([dex, name, shape, k, t, per]) => ({ dex, name, shape, key: k.split('').map(Number), tier: T[t], per }));
export const ghostImg = (g: Ghost | number) => `/ghosts/${typeof g === 'number' ? g : g.dex}.webp`;
/* the ten answers in the order the pulse radar draws them */
export const GHOST_ORDER = ['driver', 'frame', 'ego', 'outlook', 'relational', 'ram', 'gratitude', 'boundary', 'responsibility', 'agency'];

const N = 10;
const variants = (v: number[]): number[][] => {
  const out: number[][] = [];
  for (let r = 0; r < N; r++) { const a = v.slice(r).concat(v.slice(0, r)); out.push(a, a.slice().reverse()); }
  return out;
};
const canon = (v: number[]): string => variants(v).map(a => a.join('')).sort()[0];
const dist = (a: number[], b: number[]) => Math.min(...variants(b).map(s => s.reduce((t, x, i) => t + Math.abs(x - a[i]), 0)));
const CANON = new Map(GHOSTS.map(g => [canon(g.key), g]));

/** vals: the ten answers (1-4) in GHOST_ORDER. Returns null unless all ten are answered and a ghost fits. */
export const ghostFor = (vals: number[]): GhostMatch | null => {
  if (vals.length !== N || vals.some(v => !(v >= 1 && v <= 4))) return null;
  const lo = Math.min(...vals), rel = vals.map(v => v - lo);
  const hit = CANON.get(canon(rel));
  if (hit) return { ghost: hit, exact: true };
  const near = GHOSTS.filter(g => dist(rel, g.key) <= 1 && Math.max(...g.key) === Math.max(...rel));
  return near.length === 1 ? { ghost: near[0], exact: false } : null;
};
export const ghostForAnswers = (a: Record<string, number> | undefined | null): GhostMatch | null =>
  a ? ghostFor(GHOST_ORDER.map(id => a[id])) : null;
/** The one-line caption that names the match and how rare it is: "shape match · Pumpkaboo · common · about 1 in 20 evenings". */
export const ghostLine = (m: GhostMatch): string => {
  const g = m.ghost, per = g.per ? (g.per >= 1000 ? Math.round(g.per / 100) * 100 : Math.round(g.per / 10) * 10 || g.per) : null;
  return `${m.exact ? 'shape match' : 'close to'} · ${g.name} · ${g.tier}${g.tier !== 'legendary' && per ? ` · about 1 in ${per} evenings` : ''}`;
};

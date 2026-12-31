// The order board: three neighbours at a time ask for things and pay more than the market.
import { trees as orchard } from './crops';
import { goods, recipes } from './goods';
import { homes } from './homes';

export type Order = { who: number; wants: Record<string, number>; coins: number; xp: number; /** When it is pinned up. */ at: number };
export const boardSize = 3;
/** Seconds before a new order replaces one you turn down. */
export const newOrderAfter = 90;
export const neighbours = ['Maya didi', 'Hari dai', 'Sita aama', 'Gopal kaka', 'Pema', 'Kanchha', 'Laxmi', 'Dorje', 'Bimala miss', 'Ram uncle', 'Sunita', 'Tashi'] as const;

function dice(seed: number) {
  let n = (seed * 2654435761) >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let t = Math.imul(n ^ (n >>> 15), n | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** What this farm can grow or make now. */
export function canMake(level: number, kinds: ReadonlySet<string>, trees: ReadonlySet<string>) {
  return Object.keys(goods).filter((id) => {
    const g = goods[id];
    if (g.level > level || id === 'grass') return false;
    if (recipes[id]) return kinds.has(g.from);
    if (Object.hasOwn(homes, g.from)) return kinds.has(g.from);
    return g.store === 'silo' && (trees.has(id) || !isFruit(id));
  });
}
const isFruit = (id: string) => Object.hasOwn(orchard, id);

export function writeOrder(seed: number, level: number, can: readonly string[], at: number): Order {
  const roll = dice(seed + 17);
  const pick = <T>(list: readonly T[]) => list[Math.floor(roll() * list.length)];
  const wants: Record<string, number> = {};
  const lines = 1 + Math.floor(roll() * Math.min(3, 1 + level / 4));
  for (let i = 0; i < lines; i++) {
    const id = pick(can);
    const cooked = goods[id].store === 'barn';
    wants[id] = (wants[id] ?? 0) + 1 + Math.floor(roll() * (cooked ? 2 : Math.min(6, 2 + level / 3)));
  }
  const value = Object.entries(wants).reduce((sum, [id, n]) => sum + goods[id].sell * n, 0);
  return { who: Math.floor(roll() * neighbours.length), wants, coins: Math.round(value * 1.5) + 8, xp: 4 + Math.round(value / 9), at };
}

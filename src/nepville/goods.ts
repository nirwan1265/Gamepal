// Everything that can sit in storage, in one list: crops and fruit in the silo, and what
// animals and stations make in the barn.
import { crops, trees, type CropId, type TreeId } from './crops';
import { animalGoods, homes, type HomeId } from './homes';
import { stations, type Recipe, type StationId } from './stations';

export type Good = { name: string; np: string; store: 'silo' | 'barn'; level: number; sell: number; from: CropId | TreeId | HomeId | StationId };
export const goods: Record<string, Good> = {};
for (const [id, c] of Object.entries(crops))
  goods[id] = { name: c.name, np: c.np, store: 'silo', level: c.level, sell: c.sell, from: id as CropId };
for (const [id, t] of Object.entries(trees))
  goods[id] = { name: t.fruit, np: t.np, store: 'silo', level: t.level, sell: t.sell, from: id as TreeId };
for (const [id, h] of Object.entries(homes))
  goods[h.gives] = { name: animalGoods[h.gives], np: '', store: 'barn', level: h.level, sell: h.sell, from: id as HomeId };

/** A dish is worth a third more than what goes in, and a coin for every eight seconds of work. */
export function worth(r: Recipe): number {
  const parts = Object.entries(r.needs).reduce((sum, [id, n]) => sum + valueOf(id) * n, 0);
  return Math.round(parts * 1.33 + r.seconds / 8);
}
const everyRecipe: Record<string, Recipe & { station: StationId }> = {};
for (const [station, s] of Object.entries(stations))
  for (const [id, r] of Object.entries(s.recipes as Record<string, Recipe>)) everyRecipe[id] = { ...r, station: station as StationId };
export const recipes = everyRecipe;
function valueOf(id: string): number {
  return goods[id]?.sell ?? worth(recipes[id]);
}
for (const [id, r] of Object.entries(recipes))
  goods[id] = { name: r.name, np: r.np ?? '', store: 'barn', level: r.level, sell: worth(r), from: r.station };
export const recipeXP = (id: string) => 4 + Math.round(goods[id].sell / 14);

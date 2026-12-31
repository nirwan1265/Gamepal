// Farms saved before the big change (version 1) had numbered beds, one tree and one animal of
// each kind, and a barn with no limit. This moves everything onto the new land: nothing is lost.
import { crops, type CropId, type TreeId } from './crops';
import { level, newFarm, validFarm, type Farm, type Thing } from './farm';
import { fences } from './fences';
import { land, nearestFree, touching } from './grid';

type OldPlant = { id: number; readyAt: number } | null;
type OldFarm = { version: 1; xp: number; beds: OldPlant[]; yard: OldPlant[]; stock: number[]; fence?: number; ownedFences?: number[]; barnLevel?: number };
const oldCrops: CropId[] = ['tomato', 'carrot', 'potato', 'wheat', 'maize', 'eggplant', 'chilli', 'cabbage', 'cauliflower', 'pumpkin', 'strawberry', 'watermelon', 'cucumber', 'onion', 'garlic', 'peas', 'radish', 'broccoli', 'pepper', 'banana', 'rice', 'beetroot', 'spinach', 'ginger', 'pineapple'];
const oldTrees: TreeId[] = ['apple', 'orange', 'lemon', 'mango'];
const oldHomes = ['coop', 'cowshed', 'goatshed', 'yakshed'];
const oldGoods = [...oldCrops, ...oldTrees, 'egg', 'milk', 'goatCheese', 'yakButter', 'tomatoAchar', 'parotha', 'friedRice', 'kheer', 'mangoLassi', 'butterRoti', 'cheeseToast', 'appleJuice', 'wheatFlour', 'riceFlour'];
const natural = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;

export function isOldFarm(f: unknown): f is OldFarm {
  const o = f as OldFarm;
  return o?.version === 1 && natural(o.xp) && Array.isArray(o.beds) && Array.isArray(o.yard) && Array.isArray(o.stock);
}
export function moveOldFarm(o: OldFarm): Farm {
  const start = newFarm();
  // Keep the buildings and the path; the crops, tree and hen come from the old farm.
  const f: Farm = {
    ...start,
    xp: o.xp,
    stock: {},
    things: start.things.filter((t) => !['field', 'tree', 'coop'].includes(t.kind)),
    fence: natural(o.fence) && fences[o.fence] ? o.fence : 0,
    ownedFences: (o.ownedFences ?? []).filter((i) => natural(i) && !!fences[i]),
    barn: natural(o.barnLevel) ? Math.max(1, Math.min(4, o.barnLevel)) : 1,
  };
  o.stock.forEach((n, i) => {
    if (natural(n) && n && oldGoods[i]) f.stock[oldGoods[i]] = n;
  });
  // More land opens if the old beds need it. A silo that is too full just takes nothing new until some is sold.
  let id = Math.max(...f.things.map((t) => t.id));
  function put(kind: string, near: { x: number; z: number }, more: Partial<Thing>) {
    let at = nearestFree(f.things, f.land, kind, near);
    while (!at) {
      const next = land.map((l, plot) => ({ ...l, plot })).filter((l) => !f.land.includes(l.plot) && touching(f.land, l.plot)).sort((a, b) => a.level - b.level)[0];
      if (!next) return;
      f.land = [...f.land, next.plot];
      at = nearestFree(f.things, f.land, kind, near);
    }
    f.things.push({ id: ++id, kind, ...at, ...more });
  }
  o.yard.forEach((p, i) => {
    if (!p) return;
    if (i < 4) put('tree', { x: 14, z: 4 }, { what: oldTrees[i], until: natural(p.readyAt) ? p.readyAt : 0 });
    else put(oldHomes[i - 4], { x: 11, z: 6 }, { animals: [natural(p.readyAt) ? Math.max(1, p.readyAt) : 1] });
  });
  for (const bed of o.beds) {
    const what = bed ? oldCrops[bed.id] : undefined;
    put('field', { x: 2, z: 12 }, what ? { plant: { what, drinks: crops[what].drinks, until: natural(bed!.readyAt) ? bed!.readyAt : 0 } } : {});
  }
  // Land that came with the old levels.
  for (let i = 0; i < land.length; i++)
    land.forEach((l, plot) => {
      if (l.level <= Math.min(5, level(o.xp)) && !f.land.includes(plot) && touching(f.land, plot)) f.land = [...f.land, plot];
    });
  return f;
}
/** Read a saved farm of any age. Throws if it cannot be understood. */
export function readFarm(saved: unknown): Farm {
  const f = isOldFarm(saved) ? moveOldFarm(saved) : (saved as Farm);
  if (!validFarm(f)) throw Error('Invalid farm');
  return f;
}

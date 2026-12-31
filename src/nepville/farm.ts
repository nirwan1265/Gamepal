// The farm itself: what is saved, and every move the player can make.
// Lists of what can be grown, built and cooked are in crops.ts, homes.ts, stations.ts and
// buildings.ts. Time is the device's clock, so everything carries on while the game is closed.
import type { Wallet } from '../arcade/shop';
import { buildings, decor, type BuildingId } from './buildings';
import { crops, trees, yields, type CropId, type TreeId } from './crops';
import { fencePrice, fences } from './fences';
import { goods, recipes, recipeXP } from './goods';
import { firstLand, fits, land, sizeOf, touching, type Placed, type Spot } from './grid';
import { homes, type HomeId } from './homes';
import { boardSize, canMake, newOrderAfter, writeOrder, type Order } from './orders';
import { slots, stations, type StationId } from './stations';

/** A crop: how often it has been watered, and when the growing from the last watering is done. */
export type Plant = { what: CropId; drinks: number; until: number };
export type Job = { what: string; until: number };
export type Thing = Placed & {
  /** A field's crop. */
  plant?: Plant;
  /** Which fruit tree, and when its fruit is ripe. No time means it wants water. */
  what?: TreeId;
  until?: number;
  /** One number for each animal: 0 is hungry, otherwise when it has something to give. */
  animals?: number[];
  /** What a station is making, in order. */
  jobs?: Job[];
  /** When a well was last emptied. */
  since?: number;
};
export type Farm = {
  version: 2;
  xp: number;
  water: number;
  things: Thing[];
  land: number[];
  stock: Record<string, number>;
  /** Sizes of the silo and barn, from 1. */
  silo: number;
  barn: number;
  style: Partial<Record<BuildingId, string>>;
  /** Styles bought, as 'house.newari'. */
  owned: string[];
  fence: number;
  ownedFences: number[];
  orders: Order[];
  /** Counts up with every order, so each one is different. */
  orderNo: number;
};

// ---------------------------------------------------------------------------
// Levels, room and limits.
export const xpFor = (level: number) => 20 * (level - 1) * (level + 3);
export function level(xp: number) {
  let n = 1;
  while (n < 99 && xp >= xpFor(n + 1)) n++;
  return n;
}
export const fieldPrice = 10;
export const biggest = 12;
export const capacity = (f: Farm, store: 'silo' | 'barn') => (store === 'silo' ? 80 + 40 * (f.silo - 1) : 60 + 30 * (f.barn - 1));
export const upgradePrice = (size: number) => 150 * size * size;
export const stored = (f: Farm, store: 'silo' | 'barn') =>
  Object.entries(f.stock).reduce((sum, [id, n]) => sum + (goods[id].store === store ? n : 0), 0);
export const roomFor = (f: Farm, store: 'silo' | 'barn') => Math.max(0, capacity(f, store) - stored(f, store));
/** Seconds for a well to draw one bucket, how much it holds, and what a tank adds. */
export const well = { seconds: 10, holds: 15 };
export const waterRoom = (f: Farm) => 10 + 30 * f.things.filter((t) => t.kind === 'tank').length;
export const inWell = (t: Thing, now: number) => Math.max(0, Math.min(well.holds, Math.floor((now - (t.since ?? 0)) / 1000 / well.seconds)));

/** How many of a kind the farm may have at a level. */
export function limit(kind: string, lv: number): number {
  if (kind === 'field') return Math.min(80, 8 + 3 * (lv - 1));
  if (kind === 'tree') return 3 + lv;
  if (kind === 'well' || kind === 'tank') return lv >= 20 ? 4 : lv >= 12 ? 3 : lv >= 5 ? 2 : 1;
  if (Object.hasOwn(buildings, kind)) return 1;
  if (Object.hasOwn(homes, kind)) return Math.min(4, 1 + Math.floor((lv - homes[kind as HomeId].level) / 6));
  if (Object.hasOwn(stations, kind)) return lv >= stations[kind as StationId].level + 10 ? 2 : 1;
  return kind === 'path' ? 200 : 12;
}
export const countOf = (f: Farm, kind: string) => f.things.filter((t) => t.kind === kind).length;
export function levelOf(kind: string, what?: string) {
  if (kind === 'field') return 1;
  if (kind === 'tree') return trees[what as TreeId]?.level ?? Infinity;
  return ({ ...buildings, ...homes, ...stations, ...decor } as Record<string, { level: number }>)[kind]?.level ?? Infinity;
}
export function priceOf(kind: string, what?: string) {
  if (kind === 'field') return fieldPrice;
  if (kind === 'tree') return trees[what as TreeId].cost;
  return ({ ...buildings, ...homes, ...stations, ...decor } as Record<string, { cost: number }>)[kind].cost;
}
export function nameOf({ kind, what }: { kind: string; what?: string }): string {
  if (kind === 'field') return 'Soil bed';
  if (kind === 'tree') return trees[what as TreeId].name;
  return ({ ...buildings, ...homes, ...stations, ...decor } as Record<string, { name: string }>)[kind].name;
}
/** These stay on the farm: they can be moved, not sold. */
export const fixed = (kind: string) => ['house', 'barn', 'silo', 'board'].includes(kind);

// ---------------------------------------------------------------------------
// How things are doing.
/** From 0 to 1, and whether the crop has stopped to wait for water. */
export function growth(p: Plant, now: number) {
  const { drinks, seconds } = crops[p.what];
  if (!p.drinks) return { done: 0, thirsty: true, left: seconds };
  const stretch = seconds / drinks;
  const part = Math.max(0, Math.min(1, 1 - (p.until - now) / 1000 / stretch));
  const done = (p.drinks - 1 + part) / drinks;
  return { done, thirsty: part >= 1 && p.drinks < drinks, left: Math.ceil((1 - done) * seconds) };
}
export const stageNames = ['Sown', 'Sprouting', 'Growing', 'Ripe'] as const;
export const stage = (done: number) => (done >= 1 ? 3 : done > 0.5 ? 2 : done > 0.15 ? 1 : 0);

export type Need = 'sow' | 'water' | 'feed' | 'collect' | undefined;
/** What a thing wants from the farmer right now. */
export function wants(t: Thing, now: number): Need {
  if (t.kind === 'field') {
    if (!t.plant) return 'sow';
    const g = growth(t.plant, now);
    return g.done >= 1 ? 'collect' : g.thirsty ? 'water' : undefined;
  }
  if (t.kind === 'tree') return t.until === undefined ? 'water' : now >= t.until ? 'collect' : undefined;
  if (t.animals) return t.animals.some((a) => a && now >= a) ? 'collect' : t.animals.includes(0) ? 'feed' : undefined;
  if (t.jobs) return t.jobs[0] && now >= t.jobs[0].until ? 'collect' : undefined;
  if (t.kind === 'well') return inWell(t, now) >= 5 ? 'collect' : undefined;
}

// ---------------------------------------------------------------------------
// A new farm by the gate.
const ripe = (what: CropId): Plant => ({ what, drinks: crops[what].drinks, until: 0 });
export function newFarm(): Farm {
  const things: Omit<Thing, 'id'>[] = [
    { kind: 'house', x: 1, z: 1 },
    { kind: 'silo', x: 6, z: 1 },
    { kind: 'barn', x: 10, z: 0 },
    { kind: 'well', x: 1, z: 7, since: 0 },
    { kind: 'tank', x: 4, z: 7 },
    { kind: 'board', x: 7, z: 8 },
    { kind: 'coop', x: 12, z: 6, animals: [1] },
    { kind: 'tree', x: 10, z: 6, what: 'apple', until: 0 },
    { kind: 'field', x: 2, z: 12, plant: ripe('tomato') },
    { kind: 'field', x: 4, z: 12, plant: ripe('radish') },
    { kind: 'field', x: 6, z: 12, plant: { what: 'maize', drinks: 0, until: 0 } },
    { kind: 'field', x: 2, z: 14, plant: ripe('wheat') },
    { kind: 'field', x: 4, z: 14, plant: { what: 'radish', drinks: 0, until: 0 } },
    { kind: 'field', x: 6, z: 14 },
    { kind: 'scarecrow', x: 9, z: 13 },
    ...Array.from({ length: 12 }, (_, x) => ({ kind: 'path', x, z: 11 })),
  ];
  return {
    version: 2,
    xp: 0,
    water: 15,
    things: things.map((t, id) => ({ ...t, id })),
    land: [...firstLand],
    stock: { maize: 2 },
    silo: 1,
    barn: 1,
    style: {},
    owned: [],
    fence: 0,
    ownedFences: [],
    orders: [],
    orderNo: 0,
  };
}

// ---------------------------------------------------------------------------
export type FarmAction =
  | { type: 'place'; kind: string; what?: string; at: Spot }
  | { type: 'move'; id: number; at: Spot }
  | { type: 'remove'; id: number }
  | { type: 'sow'; ids: number[]; what: string }
  | { type: 'water'; ids: number[] }
  | { type: 'feed'; ids: number[] }
  | { type: 'collect'; ids: number[] }
  | { type: 'animal'; id: number }
  | { type: 'cook'; id: number; what: string }
  | { type: 'land'; plot: number }
  | { type: 'style'; building: BuildingId; style: string }
  | { type: 'fence'; style: number }
  | { type: 'upgrade'; store: 'silo' | 'barn' }
  | { type: 'sell'; what: string; amount: number }
  | { type: 'deliver'; order: number }
  | { type: 'decline'; order: number };

const natural = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;

/** Orders on the board, with any gaps filled. */
export function boardOf(f: Farm, now: number): { orders: Order[]; orderNo: number } {
  let { orderNo } = f;
  const orders = [...f.orders];
  const lv = level(f.xp);
  while (orders.length < boardSize) {
    const can = canMake(lv, new Set(f.things.map((t) => t.kind)), new Set(f.things.flatMap((t) => t.what ?? [])));
    orders.push(writeOrder(orderNo++, lv, can, now));
  }
  return { orders, orderNo };
}

/** The wallet and the farm change together. A move that is not allowed gives the same wallet back. */
export function farmMove(wallet: Wallet, a: FarmAction, now: number): Wallet {
  if (!natural(now)) return wallet;
  const old = wallet.farm ?? newFarm();
  const f: Farm = { ...old, things: [...old.things], stock: { ...old.stock } };
  const lv = level(f.xp);
  let coins = wallet.coins,
    changed = false;
  const pay = (cost: number) => {
    if (coins < cost) return false;
    coins -= cost;
    return true;
  };
  const store = (id: string, n: number) => {
    f.stock[id] = (f.stock[id] ?? 0) + n;
    if (!f.stock[id]) delete f.stock[id];
  };
  const has = (needs: Record<string, number>) => Object.entries(needs).every(([id, n]) => (f.stock[id] ?? 0) >= n);
  const use = (needs: Record<string, number>) => Object.entries(needs).forEach(([id, n]) => store(id, -n));
  /** Change one thing without touching the saved farm. */
  const edit = (id: number, change: (t: Thing) => Partial<Thing> | undefined) => {
    const i = f.things.findIndex((t) => t.id === id);
    if (i < 0) return;
    const next = change(f.things[i]);
    if (!next) return;
    f.things[i] = { ...f.things[i], ...next };
    changed = true;
  };

  switch (a.type) {
    case 'place': {
      const { kind, what, at } = a;
      if (levelOf(kind, what) > lv || countOf(f, kind) >= limit(kind, lv)) return wallet;
      if (!fits(f.things, f.land, kind, at) || !pay(priceOf(kind, what))) return wallet;
      const id = 1 + Math.max(-1, ...f.things.map((t) => t.id));
      f.things.push({
        id,
        kind,
        x: at.x,
        z: at.z,
        ...(at.turn ? { turn: at.turn % 4 } : {}),
        ...(kind === 'tree' ? { what: what as TreeId } : {}),
        ...(Object.hasOwn(homes, kind) ? { animals: [] } : {}),
        ...(Object.hasOwn(stations, kind) ? { jobs: [] } : {}),
        ...(kind === 'well' ? { since: now } : {}),
      });
      f.xp += Math.min(60, Math.floor(priceOf(kind, what) / 25));
      changed = true;
      break;
    }
    case 'move':
      edit(a.id, (t) => (fits(f.things, f.land, t.kind, a.at, t.id) ? { x: a.at.x, z: a.at.z, turn: (a.at.turn ?? 0) % 4 } : undefined));
      break;
    case 'remove': {
      const t = f.things.find((q) => q.id === a.id);
      if (!t || fixed(t.kind) || t.plant || t.animals?.length || t.jobs?.length) return wallet;
      coins += Math.floor(priceOf(t.kind, t.what) / 2);
      f.things = f.things.filter((q) => q !== t);
      changed = true;
      break;
    }
    case 'sow': {
      const crop = Object.hasOwn(crops, a.what) ? crops[a.what as CropId] : undefined;
      if (!crop || crop.level > lv) return wallet;
      for (const id of a.ids)
        edit(id, (t) => (t.kind === 'field' && !t.plant && pay(crop.cost) ? { plant: { what: a.what as CropId, drinks: 0, until: 0 } } : undefined));
      break;
    }
    case 'water':
      for (const id of a.ids)
        edit(id, (t) => {
          if (f.water < 1 || wants(t, now) !== 'water') return;
          f.water--;
          if (t.plant) {
            const { seconds, drinks } = crops[t.plant.what];
            return { plant: { ...t.plant, drinks: t.plant.drinks + 1, until: now + (seconds / drinks) * 1000 } };
          }
          return { until: now + trees[t.what!].seconds * 1000 };
        });
      break;
    case 'feed':
      for (const id of a.ids)
        edit(id, (t) => {
          if (!t.animals?.includes(0)) return;
          const { eats, seconds } = homes[t.kind as HomeId];
          let fed = false;
          const animals = t.animals.map((when) => {
            if (when || !has({ [eats]: 1 })) return when;
            store(eats, -1);
            fed = true;
            return now + seconds * 1000;
          });
          return fed ? { animals } : undefined;
        });
      break;
    case 'collect':
      for (const id of a.ids) edit(id, (t) => gather(f, t, now, store));
      break;
    case 'animal':
      edit(a.id, (t) => {
        const home = Object.hasOwn(homes, t.kind) ? homes[t.kind as HomeId] : undefined;
        if (!home || t.animals!.length >= home.room || !pay(home.price)) return;
        f.xp += 5;
        return { animals: [...t.animals!, 0] };
      });
      break;
    case 'cook':
      edit(a.id, (t) => {
        const r = Object.hasOwn(recipes, a.what) ? recipes[a.what] : undefined;
        if (!r || r.station !== t.kind || r.level > lv || t.jobs!.length >= slots || !has(r.needs)) return;
        use(r.needs);
        const start = Math.max(now, t.jobs!.at(-1)?.until ?? 0);
        return { jobs: [...t.jobs!, { what: a.what, until: start + r.seconds * 1000 }] };
      });
      break;
    case 'land': {
      const plot = land[a.plot];
      if (!plot || f.land.includes(a.plot) || plot.level > lv || !touching(f.land, a.plot) || !pay(plot.cost)) return wallet;
      f.land = [...f.land, a.plot];
      f.xp += 20;
      changed = true;
      break;
    }
    case 'style': {
      const styles = (buildings[a.building] as { styles?: Record<string, { cost: number }> } | undefined)?.styles;
      if (!styles || !Object.hasOwn(styles, a.style)) return wallet;
      const name = a.building + '.' + a.style;
      if (styles[a.style].cost && !f.owned.includes(name)) {
        if (!pay(styles[a.style].cost)) return wallet;
        f.owned = [...f.owned, name];
      }
      f.style = { ...f.style, [a.building]: a.style };
      changed = true;
      break;
    }
    case 'fence':
      if (!natural(a.style) || !fences[a.style] || !pay(fencePrice(f, a.style))) return wallet;
      f.ownedFences = [...new Set([...f.ownedFences, f.fence, a.style])];
      f.fence = a.style;
      changed = true;
      break;
    case 'upgrade':
      if (f[a.store] >= biggest || !pay(upgradePrice(f[a.store]))) return wallet;
      f[a.store]++;
      changed = true;
      break;
    case 'sell':
      if (!Object.hasOwn(goods, a.what) || !natural(a.amount) || !a.amount || !has({ [a.what]: a.amount })) return wallet;
      store(a.what, -a.amount);
      coins += goods[a.what].sell * a.amount;
      changed = true;
      break;
    case 'deliver':
    case 'decline': {
      Object.assign(f, boardOf(f, now));
      const order = f.orders[a.order];
      if (!order || order.at > now) return wallet;
      if (a.type === 'deliver') {
        if (!has(order.wants)) return wallet;
        use(order.wants);
        coins += order.coins;
        f.xp += order.xp;
      }
      f.orders = f.orders.filter((o) => o !== order);
      const next = boardOf(f, a.type === 'decline' ? now + newOrderAfter * 1000 : now);
      // The new one takes the old one's place on the board.
      const [fresh] = next.orders.splice(-1);
      next.orders.splice(a.order, 0, fresh);
      Object.assign(f, next);
      changed = true;
      break;
    }
  }
  return changed && natural(coins) ? { ...wallet, coins, farm: f } : wallet;
}

/** Take what is ready, as far as there is room for it. */
function gather(f: Farm, t: Thing, now: number, store: (id: string, n: number) => void): Partial<Thing> | undefined {
  if (wants(t, now) !== 'collect' && t.kind !== 'well') return;
  if (t.plant) {
    if (roomFor(f, 'silo') < yields.field) return;
    store(t.plant.what, yields.field);
    f.xp += crops[t.plant.what].xp;
    return { plant: undefined };
  }
  if (t.kind === 'tree') {
    if (roomFor(f, 'silo') < yields.tree) return;
    store(t.what!, yields.tree);
    f.xp += trees[t.what!].xp;
    return { until: undefined };
  }
  if (t.animals) {
    const home = homes[t.kind as HomeId];
    let took = 0;
    const animals = t.animals.map((when) => {
      if (!when || now < when || roomFor(f, 'barn') < yields.animal) return when;
      store(home.gives, yields.animal);
      took++;
      return 0;
    });
    f.xp += took * home.xp;
    return took ? { animals } : undefined;
  }
  if (t.jobs) {
    let jobs = t.jobs;
    while (jobs[0] && now >= jobs[0].until && roomFor(f, 'barn') > 0) {
      store(jobs[0].what, 1);
      f.xp += recipeXP(jobs[0].what);
      jobs = jobs.slice(1);
    }
    return jobs === t.jobs ? undefined : { jobs };
  }
  if (t.kind === 'well') {
    const take = Math.min(inWell(t, now), waterRoom(f) - f.water);
    if (take < 1) return;
    f.water += take;
    // Whatever does not fit in the tank stays in the well.
    return { since: now - (inWell(t, now) - take) * well.seconds * 1000 };
  }
}

// ---------------------------------------------------------------------------
/** Whether a saved farm can be trusted. Old farms go through readFarm in oldFarm.ts first. */
export function validFarm(f: Farm): boolean {
  if (f?.version !== 2 || !natural(f.xp) || !natural(f.water) || !Array.isArray(f.things) || !Array.isArray(f.land)) return false;
  const known = (kind: string) => kind === 'field' || kind === 'tree' || [buildings, homes, stations, decor].some((list) => Object.hasOwn(list, kind));
  const ids = new Set<number>();
  for (const t of f.things) {
    if (!t || !natural(t.id) || ids.has(t.id) || typeof t.kind !== 'string' || !known(t.kind)) return false;
    ids.add(t.id);
    if (![t.x, t.z, t.turn ?? 0].every(natural) || (t.turn ?? 0) > 3) return false;
    if (t.plant && (!Object.hasOwn(crops, t.plant.what) || !natural(t.plant.drinks) || t.plant.drinks > crops[t.plant.what].drinks || !Number.isFinite(t.plant.until))) return false;
    if (t.kind === 'tree' && (!t.what || !Object.hasOwn(trees, t.what) || (t.until !== undefined && !Number.isFinite(t.until)))) return false;
    if (Object.hasOwn(homes, t.kind) && (!Array.isArray(t.animals) || t.animals.length > homes[t.kind as HomeId].room || !t.animals.every(Number.isFinite))) return false;
    if (Object.hasOwn(stations, t.kind) && (!Array.isArray(t.jobs) || t.jobs.length > slots || !t.jobs.every((j) => recipes[j?.what]?.station === t.kind && Number.isFinite(j.until)))) return false;
  }
  return (
    f.land.every((p) => natural(p) && !!land[p]) &&
    !!f.stock && Object.entries(f.stock).every(([id, n]) => Object.hasOwn(goods, id) && natural(n)) &&
    [f.silo, f.barn].every((n) => natural(n) && n >= 1 && n <= biggest) &&
    natural(f.fence) && !!fences[f.fence] && Array.isArray(f.ownedFences) && Array.isArray(f.owned) &&
    typeof f.style === 'object' && natural(f.orderNo) && Array.isArray(f.orders) &&
    f.orders.every((o) => natural(o?.coins) && natural(o.xp) && Number.isFinite(o.at) && Object.entries(o.wants ?? {}).every(([id, n]) => Object.hasOwn(goods, id) && natural(n)))
  );
}
/** Tiles taken by a thing, for the map and for walking. */
export const footprint = (t: Placed) => sizeOf(t.kind, t.turn);

// A made-up farm for visits to players who are not on this device. The same name always gives
// the same farm.
import { crops, trees, type CropId, type TreeId } from './crops';
import { buildings, type BuildingId } from './buildings';
import { limit, newFarm, xpFor, type Farm, type Thing } from './farm';
import { fences } from './fences';
import { land, nearestFree } from './grid';
import { homes, type HomeId } from './homes';
import { stations } from './stations';

export function neighbourFarm(name: string, lv?: number): Farm {
  const seed = Array.from(name).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const level = lv ?? 4 + (seed % 12);
  const pick = <T>(list: readonly T[], i: number) => list[(seed + i * 7) % list.length];
  const f = newFarm();
  f.xp = xpFor(level);
  f.land = land.flatMap((p, i) => (p.level <= level ? [i] : []));
  f.fence = seed % fences.length;
  for (const [kind, b] of Object.entries(buildings)) if ('styles' in b) f.style[kind as BuildingId] = pick(Object.keys(b.styles), kind.length);
  const open = <T extends { level: number }>(list: Record<string, T>) => Object.keys(list).filter((k) => list[k].level <= level);
  const add = (kind: string, near: { x: number; z: number }, more: Partial<Thing> = {}) => {
    const at = nearestFree(f.things, f.land, kind, near);
    if (at) f.things.push({ id: f.things.length, kind, ...at, ...more } as Thing);
  };
  open(homes).forEach((k, i) => add(k, { x: 12 + (i % 2) * 6, z: 6 + i * 3 }, { animals: Array(homes[k as HomeId].room).fill(Infinity) }));
  open(stations).forEach((k, i) => add(k, { x: 20 - (i % 3) * 5, z: 1 + i * 2 }, { jobs: [] }));
  const orchard = open(trees) as TreeId[];
  for (let i = 0; i < Math.min(limit('tree', level), 14); i++) add('tree', { x: 1, z: 18 + i }, { what: pick(orchard, i), until: 0 });
  const seeds = open(crops) as CropId[];
  f.things = f.things.filter((t) => t.kind !== 'field').map((t, id) => ({ ...t, id }));
  for (let i = 0; i < Math.min(limit('field', level), 40); i++) {
    const what = pick(seeds, i >> 1);
    add('field', { x: 2, z: 12 }, { plant: { what, drinks: crops[what].drinks, until: i % 3 ? 0 : Infinity } });
  }
  return f;
}

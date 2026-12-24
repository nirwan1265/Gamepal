import type { Match, Player, Point, Team } from './engine';
import pitch from './pitch.json';

export const items = {
  Fireball: ['🔥', 'Shot'],
  'Frozen Pass': ['❄️', 'Pass'],
  'Ghost Ball': ['👻', 'Pass'],
  Tornado: ['🌀', 'Shot'],
  Illusion: ['🪄', 'Shot'],
  Rocket: ['🚀', 'Boost'],
  Magnet: ['🧲', 'Boost'],
  Giant: ['🦍', 'Boost'],
  Banana: ['🍌', 'Throw'],
  Ice: ['🧊', 'Throw'],
  Bubble: ['🫧', 'Throw'],
  Punch: ['🥊', 'Throw'],
  Whirlwind: ['🌪️', 'Throw'],
  Slow: ['🐢', 'Throw'],
  Chicken: ['🐔', 'Throw'],
  Reverse: ['🔄', 'Throw'],
  Bees: ['🐝', 'Throw'],
  Buffalo: ['🐃', 'Throw'],
  Momo: ['🥟', 'Boost'],
  Kite: ['🪁', 'Pass'],
  Blizzard: ['🏔️', 'Throw'],
  Monkey: ['🐒', 'Throw'],
} as const;
export type Item = keyof typeof items;
type Effect = Point & { item: Item; side: Team; from: Point; age: number; duration: number; travel: number };
export type Status = { item: Item; left: number; duration: number; dx?: number; dz?: number };
const names = Object.keys(items) as Item[];
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const bound = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));
export const directions = ['Defense', 'Pass', 'Shot'] as const;
export const rechargeSeconds = [25, 25, 30] as const;
export const shortcuts = ['Q', 'W', 'E'] as const;
export type Loadout = [Item, Item, Item];
export const defaults: Loadout = ['Banana', 'Frozen Pass', 'Fireball'];
export function choices(slot: number) {
  return names.filter(item => items[item][1] === (slot === 0 ? 'Throw' : directions[slot]) ||
    (slot > 0 && items[item][1] === 'Boost'));
}
export function readPowers(raw: string | null): Loadout {
  try {
    const saved = JSON.parse(raw ?? 'null');
    if (Array.isArray(saved) && saved.length === 3 && saved.every((v, i) => choices(i).includes(v)) &&
        new Set(saved).size === 3) return [saved[0], saved[1], saved[2]];
  } catch { /* Keep the starter trio for a damaged preference. */ }
  return [...defaults];
}
export function frenzy(seed: number) {
  const pick = (slot: number) => {
    const pool = choices(slot).filter(item => items[item][1] !== 'Boost');
    return pool[Math.floor(roll({seed: (seed + slot * 7919) >>> 0}) * pool.length)];
  };
  return {
    seed: seed >>> 0, think: 1, effects: [] as Effect[],
    slots: [[...defaults], [pick(0), pick(1), pick(2)]] as [Loadout, Loadout],
    timers: [[0, 0, 0], [0, 0, 0]],
  };
}
function roll(state: { seed: number }) {
  state.seed = (Math.imul(1664525, state.seed) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
export function available(g: Match, side: Team, item: Item) {
  const slot = g.frenzy.slots[side].indexOf(item);
  if (slot < 0 || g.frenzy.timers[side][slot] > 0) return false;
  const actor = g.players[side ? g.owner : g.selected];
  const carrier = g.players[g.owner];
  if (g.phase !== 'play' || !carrier || carrier.keeper || carrier.bench) return false;
  if (items[item][1] === 'Throw') return carrier.side !== side && !carrier.immune &&
    (side === 1 || (!actor.keeper && !actor.bench && !actor.frozen && !actor.stun));
  if (items[item][1] === 'Boost' && carrier.boost) return false;
  return actor === carrier && carrier.side === side && !carrier.frozen;
}
export function affect(p: Player, item: Item, duration: number) {
  if (p.keeper || p.bench || p.immune) return false;
  p.immune = 5;
  p.affliction = { item, duration, left: duration };
  if (['Banana','Bubble','Buffalo','Frozen Pass','Chicken'].includes(item)) {
    p.frozen = duration;
    p.challengeTime = p.followThrough = 0;
  }
  return true;
}
export function throwItem(g: Match, source: Player, item: Item, x: number, z: number) {
  const carrier = g.players[g.owner];
  const target = {
    x: bound(carrier.x + carrier.vx * 0.28 + x * 6, pitch.halfLength - 1),
    z: bound(carrier.z + carrier.vz * 0.28 + z * 6, pitch.halfWidth - 1),
  };
  const duration = item === 'Ice' || item === 'Blizzard' ? 3 : item === 'Banana' ? 2.5 :
    item === 'Buffalo' || item === 'Whirlwind' ? 1.4 : 0.25;
  g.frenzy.effects.push({ ...target, from: { x: source.x, z: source.z }, side: source.side,
    age: 0, travel: 0.32, duration, item });
}
export function location(effect: Effect) {
  const u = Math.min(1, effect.age / effect.travel);
  const sweep = effect.item === 'Buffalo' ? (effect.age - effect.travel) / effect.duration * 26 - 7 : 0;
  return {
    x: effect.from.x * (1 - u) + (effect.x + (effect.side ? -sweep : sweep)) * u,
    z: effect.from.z * (1 - u) + effect.z * u,
    height: (1 - u) * (1 + 12 * u),
  };
}
export function area(item: Item) {
  return item === 'Blizzard' ? 6 : item === 'Whirlwind' ? 5 : item === 'Ice' ? 3.4 : 1.95;
}
function impact(g: Match, effect: Effect, p: Player) {
  const item = effect.item;
  const duration = item === 'Slow' ? 2 : item === 'Banana' ? 0.84 : 1.25;
  if (!affect(p, item, duration)) return;
  if (p.affliction) {
    p.affliction.dx = effect.x - p.x;
    p.affliction.dz = effect.z - p.z;
  }
  if (p.id !== g.owner || !['Banana','Punch','Monkey','Bubble','Chicken','Buffalo'].includes(item)) return;
  const angle = item === 'Monkey' ? roll(g.frenzy) * Math.PI * 2 : Math.atan2(p.z - effect.from.z, p.x - effect.from.x);
  const force = item === 'Punch' ? 18 : item === 'Monkey' ? 12 : 5;
  g.owner = g.target = -1;
  g.pickup = 0.42;
  g.ball.vx = force * Math.cos(angle);
  g.ball.vz = force * Math.sin(angle);
  g.ball.vy = item === 'Monkey' ? 5 : 1.8;
  g.skill = null;
  g.exchange = null;
  g.rethink = 0;
}
export function updateItems(g: Match, dt: number) {
  const state = g.frenzy;
  state.think -= dt;
  for (const timers of state.timers) {
    for (let i = 0; i < timers.length; i++) timers[i] = timers[i] <= dt + 1e-8 ? 0 : timers[i] - dt;
  }
  for (const p of g.players) {
    p.immune = p.immune <= dt + 1e-8 ? 0 : p.immune - dt;
    if (p.boost && (p.boost.left -= dt) <= 0) p.boost = undefined;
    if (p.affliction && (p.affliction.left -= dt) <= 0) p.affliction = undefined;
  }
  for (const effect of state.effects) {
    effect.age += dt;
    if (effect.age < effect.travel) continue;
    const spot = location(effect);
    for (const p of g.players) {
      if (p.side === effect.side || p.immune || p.keeper || p.bench || gap(p, spot) > area(effect.item)) continue;
      impact(g, effect, p);
      if (area(effect.item) < 2 && effect.item !== 'Buffalo') {
        effect.age = effect.duration + effect.travel;
        break;
      }
    }
  }
  if (state.effects.length) state.effects = state.effects.filter(e => e.age < e.travel + e.duration);
}
export function modifyRun(p: Player) {
  const hit = p.affliction;
  if (!hit || p.stun || p.challengeTime || p.keeper || p.bench) return;
  if (hit.item === 'Bees') {
    p.vx = p.side ? 4 : -4;
    p.vz = (hit.dz ?? 0) > 0 ? -5 : 5;
  } else if (hit.item === 'Whirlwind') {
    const angle = 3 * (hit.duration - hit.left);
    const dx = hit.dx ?? 0, dz = hit.dz ?? 0;
    p.vx = 1.6 * (dx * Math.cos(angle) - dz * Math.sin(angle));
    p.vz = 1.6 * (dz * Math.cos(angle) + dx * Math.sin(angle));
  }
}

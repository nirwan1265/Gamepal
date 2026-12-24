import { expect, it } from 'vitest';
import { start, rules, step, useItem, trajectory } from './engine';
import { affect, choices, readPowers, defaults, items, updateItems, type Item } from './frenzy';

function live() {
  const g = start(172);
  g.phase = 'play';
  g.frenzy.think = 100;

  return g;
}

it('keeps all choices valid and falls back for invalid saved powers', () => {
  expect(readPowers('["Ice","Kite","Giant"]')).toEqual(['Ice','Kite','Giant']);
  expect(readPowers('["Fireball","Kite","Ice"]')).toEqual(defaults);
  expect(readPowers('["Ice","Rocket","Rocket"]')).toEqual(defaults);
  expect(new Set([0,1,2].flatMap(choices))).toEqual(new Set(Object.keys(items)));
});

it.each(['Banana','Blizzard'] as const)('times %s independently and preserves recharge on swap', item => {
  const g = live();
  g.owner = g.last = 12;
  g.frenzy.slots[0][0] = item;
  expect(useItem(g,0)).toBe(true);
  g.frenzy.slots[0][0] = 'Chicken';
  expect(useItem(g,0)).toBe(false);
  expect(g.frenzy.timers[0]).toEqual([25,0,0]);
  g.frenzy.effects = [];
  for (let i = 1; i < 25 / rules.step; i++) updateItems(g, rules.step);
  expect(useItem(g,0)).toBe(false);
  updateItems(g,rules.step);
  expect(useItem(g,0)).toBe(true);
});

it.each([1, 2])('uses the timer of the equipped direction for a boost in slot %i', slot => {
  const g = live();
  g.frenzy.slots[0][slot] = 'Rocket';
  expect(useItem(g, slot)).toBe(true);
  expect(g.frenzy.timers[0]).toEqual(slot === 1 ? [0, 25, 0] : [0, 0, 30]);
  expect(g.frenzy.timers[1]).toEqual([0, 0, 0]);
});

it('protects keepers, rejects stacking and allows a new hit after five seconds', () => {
  const g = live();
  expect(affect(g.players[0], 'Banana', 1)).toBe(false);
  const p = g.players[3];
  expect(affect(p, 'Slow', 2)).toBe(true);
  for (let i = 0; i < 599; i++) updateItems(g, rules.step);
  expect(affect(p, 'Bubble', 1)).toBe(false);
  updateItems(g, rules.step);
  expect(affect(p, 'Bubble', 1)).toBe(true);
});

it.each(Object.keys(items) as Item[])('uses %s from its equipped slot only in its valid phase', item => {
  const g = live();
  const slot = [0,1,2].find(i => choices(i).includes(item))!;
  g.frenzy.slots[0][slot] = item;
  const prank = items[item][1] === 'Throw';
  if (prank) g.owner = g.last = 12;
  g.phase = 'kickoff';
  expect(useItem(g, slot)).toBe(false);
  g.phase = 'play';
  expect(useItem(g, slot)).toBe(true);
  expect(g.frenzy.timers[0][slot]).toBe(slot === 2 ? 30 : 25);
  if (prank) {
    const victim = g.players[g.owner];
    for (let i = 0; i < 100; i++) updateItems(g, rules.step);
    expect(victim.affliction?.item).toBe(item);
    if (item === 'Banana') expect(g.owner).toBe(-1);
  } else if (items[item][1] === 'Boost') {
    expect(g.players[g.owner].boost?.item).toBe(item);
  } else {
    expect(g.flight?.item).toBe(item);
    const f = g.flight!;
    expect(trajectory(f, f.duration).z).toBeCloseTo(f.end.z);
  }
});

it.each(['Fireball', 'Frozen Pass'] as const)('%s beats just the first interceptor', item => {
  const g = live();
  const slot = item === 'Fireball' ? 2 : 1;
  Object.assign(g.players[4], {x: 18, z: 0});
  expect(useItem(g, slot, 0, 1, 0)).toBe(true);
  const f = g.flight!;
  const first = g.players[9], second = g.players[10];
  Object.assign(first, trajectory(f, 0.07));
  Object.assign(second, trajectory(f, 0.15));
  for (let i = 0; i < 30 && g.flight; i++) step(g);
  expect(f.pierced).toBe(first.id);
  expect(g.owner).toBe(second.id);
  if (item === 'Frozen Pass') expect(first.frozen).toBeGreaterThan(1.25);
  expect(second.frozen).toBe(0);
});

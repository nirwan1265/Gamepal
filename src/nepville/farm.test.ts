import { describe, expect, it } from 'vitest';
import { totals } from '../account/model';
import { initialProgress } from '../arcade/progress';
import { initialWallet, readWallet, type Wallet } from '../arcade/shop';
import { crops, trees, yields, type CropId } from './crops';
import { biggest, boardOf, capacity, countOf, farmMove, growth, level, levelOf, limit, newFarm, priceOf, roomFor, upgradePrice, validFarm, wants, waterRoom, well, xpFor, type Farm, type FarmAction } from './farm';
import { fences } from './fences';
import { goods, recipes, worth } from './goods';
import { firstLand, fits, land, nearestFree, structures, touching } from './grid';
import { homes } from './homes';
import { boardSize, canMake, writeOrder } from './orders';
import { moveOldFarm, readFarm } from './oldFarm';
import { slots, stations, type Recipe } from './stations';

const rich = (change: Partial<Farm> = {}): Wallet => ({ ...initialWallet, coins: 1e6, farm: { ...newFarm(), ...change } });
/** A farm with all its land, at a level. */
const grown = (lv: number, change: Partial<Farm> = {}) => rich({ xp: xpFor(lv), land: land.map((_, i) => i), silo: biggest, barn: biggest, ...change });
const farm = (w: Wallet) => w.farm!;
const last = (w: Wallet) => farm(w).things.at(-1)!;
const thing = (w: Wallet, kind: string) => farm(w).things.find((t) => t.kind === kind)!;
function place(w: Wallet, kind: string, now = 0, what?: string) {
  const at = nearestFree(farm(w).things, farm(w).land, kind, { x: 20, z: 20 })!;
  return farmMove(w, { type: 'place', kind, what, at }, now);
}

describe('levels and what they open', () => {
  it('climbs more slowly each level', () => {
    expect([1, 2, 5, 10].map(xpFor)).toEqual([0, 100, 640, 2340]);
    for (let lv = 1; lv < 40; lv++) {
      expect(level(xpFor(lv))).toBe(lv);
      expect(level(xpFor(lv + 1) - 1)).toBe(lv);
    }
  });
  it('never asks for something that opens later', () => {
    for (const [id, r] of Object.entries(recipes)) {
      expect(r.level, id).toBeGreaterThanOrEqual(stations[r.station].level);
      for (const need of Object.keys(r.needs)) {
        expect(goods[need], id + ' needs ' + need).toBeDefined();
        expect(goods[need].level, id + ' needs ' + need).toBeLessThanOrEqual(r.level);
      }
    }
    for (const [id, h] of Object.entries(homes)) expect(crops[h.eats].level, id).toBeLessThanOrEqual(h.level);
  });
  it('opens something new at every level up to 16', () => {
    const levels = [...Object.values(goods), ...Object.values(structures), ...land].map((v) => v.level);
    for (let lv = 1; lv <= 16; lv++) expect(levels, 'level ' + lv).toContain(lv);
  });
  it('has Nepali names, unique ids and a profit in everything', () => {
    for (const [id, c] of Object.entries(crops)) {
      expect(c.np).not.toBe('');
      expect(c.sell * yields.field, id).toBeGreaterThan(c.cost);
    }
    const ids = [...Object.keys(crops), ...Object.keys(trees), ...Object.values(homes).map((h) => h.gives), ...Object.keys(recipes)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(goods)).toHaveLength(ids.length);
    for (const [id, r] of Object.entries(recipes)) {
      const parts = Object.entries(r.needs).reduce((n, [need, k]) => n + goods[need].sell * k, 0);
      expect(goods[id].sell, id).toBeGreaterThan(parts);
      expect(goods[id].sell).toBe(worth(r));
    }
  });
});

describe('fields and water', () => {
  it('grows nothing until it is watered, and each crop as long as it says', () => {
    for (const id of Object.keys(crops) as CropId[]) {
      const c = crops[id];
      let w = place(grown(40), 'field');
      const field = last(w).id;
      const before = w.coins;
      w = farmMove(w, { type: 'sow', ids: [field], what: id }, 1000);
      expect(w.coins).toBe(before - c.cost);
      expect(wants(last(w), 1e12)).toBe('water');
      expect(farmMove(w, { type: 'collect', ids: [field] }, 1e12)).toBe(w);
      let now = 1000;
      for (let drink = 0; drink < c.drinks; drink++) {
        const water = farm(w).water;
        w = farmMove(w, { type: 'water', ids: [field] }, now);
        expect(farm(w).water).toBe(water - 1);
        // One drink is enough at a time.
        expect(farmMove(w, { type: 'water', ids: [field] }, now + 1)).toBe(w);
        now += (c.seconds / c.drinks) * 1000;
        expect(wants(last(w), now - 1)).toBeUndefined();
      }
      expect(growth(last(w).plant!, now).done).toBe(1);
      const had = farm(w).stock[id] ?? 0;
      const xp = farm(w).xp;
      w = farmMove(readWallet(JSON.stringify(w)), { type: 'collect', ids: [field] }, now);
      expect(farm(w).stock[id]).toBe(had + yields.field);
      expect(farm(w).xp).toBe(xp + c.xp);
      expect(wants(last(w), now)).toBe('sow');
    }
  });
  it('waters as many as there is water for', () => {
    let w = rich({ water: 1 });
    const ids = farm(w).things.filter((t) => wants(t, 5) === 'water').map((t) => t.id);
    expect(ids.length).toBeGreaterThan(1);
    w = farmMove(w, { type: 'water', ids }, 5);
    expect(farm(w).water).toBe(0);
    expect(farm(w).things.filter((t) => wants(t, 5) === 'water')).toHaveLength(ids.length - 1);
    expect(farmMove(w, { type: 'water', ids }, 5)).toBe(w);
  });
  it('fills the well by itself and collects into the tank, keeping what does not fit', () => {
    let w = rich({ water: 35 });
    const id = thing(w, 'well').id;
    const full = well.seconds * well.holds * 1000;
    expect(waterRoom(farm(w))).toBe(40);
    w = farmMove(w, { type: 'collect', ids: [id] }, full * 3);
    expect(farm(w).water).toBe(40);
    expect(farmMove(w, { type: 'collect', ids: [id] }, full * 3)).toBe(w);
    w = farmMove({ ...w, farm: { ...farm(w), water: 0 } }, { type: 'collect', ids: [id] }, full * 3);
    expect(farm(w).water).toBe(well.holds - 5);
    expect(farmMove(w, { type: 'collect', ids: [id] }, full * 3 + 9999)).toBe(w);
    expect(farm(farmMove(w, { type: 'collect', ids: [id] }, full * 3 + 10000)).water).toBe(well.holds - 4);
  });
});

describe('trees and animals', () => {
  it('gives fruit again and again, after water each time', () => {
    for (const what of Object.keys(trees)) {
      let w = place(grown(40), 'tree', 0, what);
      const { id } = last(w);
      for (let round = 1; round <= 2; round++) {
        expect(wants(last(w), 1e9)).toBe('water');
        w = farmMove(w, { type: 'water', ids: [id] }, 1000);
        const ripe = 1000 + trees[what as 'apple'].seconds * 1000;
        expect(farmMove(w, { type: 'collect', ids: [id] }, ripe - 1)).toBe(w);
        w = farmMove(w, { type: 'collect', ids: [id] }, ripe);
        expect(farm(w).stock[what]).toBe(yields.tree * round);
      }
    }
  });
  it('fills each home with its own animals, feeds them from the silo and collects', () => {
    for (const [kind, h] of Object.entries(homes)) {
      let w = place(grown(40), kind);
      const { id } = last(w);
      for (let i = 0; i < h.room; i++) {
        const before = w.coins;
        w = farmMove(w, { type: 'animal', id }, 0);
        expect(w.coins).toBe(before - h.price);
      }
      expect(farmMove(w, { type: 'animal', id }, 0)).toBe(w);
      expect(wants(last(w), 0)).toBe('feed');
      const hungry = { ...w, farm: { ...farm(w), stock: {} } };
      expect(farmMove(hungry, { type: 'feed', ids: [id] }, 0)).toBe(hungry);
      // Food for all but one.
      w = { ...w, farm: { ...farm(w), stock: { [h.eats]: h.room - 1 } } };
      w = farmMove(w, { type: 'feed', ids: [id] }, 0);
      expect(farm(w).stock[h.eats]).toBeUndefined();
      expect(last(w).animals!.filter((a) => !a)).toHaveLength(1);
      w = farmMove(w, { type: 'collect', ids: [id] }, h.seconds * 1000);
      expect(farm(w).stock[h.gives]).toBe(h.room - 1);
      expect(last(w).animals!.every((a) => a === 0)).toBe(true);
    }
  });
});

describe('mills and food stations', () => {
  it('makes everything on the menu', () => {
    for (const [what, r] of Object.entries(recipes)) {
      let w = place(grown(40, { stock: {} }), r.station);
      const { id } = last(w);
      expect(farmMove(w, { type: 'cook', id, what }, 0)).toBe(w);
      w = { ...w, farm: { ...farm(w), stock: { ...r.needs } } };
      w = farmMove(w, { type: 'cook', id, what }, 0);
      expect(farm(w).stock).toEqual({});
      expect(farmMove(w, { type: 'collect', ids: [id] }, r.seconds * 1000 - 1)).toBe(w);
      w = farmMove(w, { type: 'collect', ids: [id] }, r.seconds * 1000);
      expect(farm(w).stock).toEqual({ [what]: 1 });
    }
  });
  it('works through its queue one after the other', () => {
    let w = place(grown(10, { stock: { wheat: 20 } }), 'watermill');
    const { id } = last(w);
    for (let i = 0; i < slots; i++) w = farmMove(w, { type: 'cook', id, what: 'wheatFlour' }, 0);
    expect(farmMove(w, { type: 'cook', id, what: 'wheatFlour' }, 0)).toBe(w);
    expect(last(w).jobs!.map((j) => j.until)).toEqual([60000, 120000, 180000]);
    w = farmMove(w, { type: 'collect', ids: [id] }, 125000);
    expect(farm(w).stock.wheatFlour).toBe(2);
    expect(last(w).jobs).toHaveLength(1);
  });
  it('only cooks its own recipes, once the level is there', () => {
    const w = place(grown(5, { stock: { rice: 9, millet: 9, apple: 9 } }), 'watermill');
    const { id } = last(w);
    for (const what of ['milletFlour', 'appleJuice', 'toString']) expect(farmMove(w, { type: 'cook', id, what }, 0)).toBe(w);
    expect(farmMove(w, { type: 'cook', id, what: 'riceFlour' }, 0)).not.toBe(w);
  });
});

describe('storage', () => {
  it('stops collecting when the silo or barn is full, and grows when upgraded', () => {
    let w = rich({ stock: { radish: 80 } });
    const ripe = farm(w).things.find((t) => t.plant && wants(t, 9) === 'collect')!;
    expect(roomFor(farm(w), 'silo')).toBe(0);
    expect(roomFor(farm(w), 'barn')).toBe(60);
    expect(farmMove(w, { type: 'collect', ids: [ripe.id] }, 9)).toBe(w);
    const before = w.coins;
    w = farmMove(w, { type: 'upgrade', store: 'silo' }, 9);
    expect(w.coins).toBe(before - upgradePrice(1));
    expect(capacity(farm(w), 'silo')).toBe(120);
    expect(farmMove(w, { type: 'collect', ids: [ripe.id] }, 9)).not.toBe(w);
    const top = rich({ barn: biggest });
    expect(farmMove(top, { type: 'upgrade', store: 'barn' }, 9)).toBe(top);
  });
  it('pays for exactly what is sold', () => {
    const w = rich({ stock: { tomato: 5 } });
    const sold = farmMove(w, { type: 'sell', what: 'tomato', amount: 3 }, 0);
    expect(sold.coins - w.coins).toBe(3 * goods.tomato.sell);
    expect(farm(sold).stock.tomato).toBe(2);
    for (const amount of [0, -1, 6, 1.5]) expect(farmMove(w, { type: 'sell', what: 'tomato', amount }, 0)).toBe(w);
    expect(farmMove(w, { type: 'sell', what: 'constructor', amount: 1 }, 0)).toBe(w);
  });
});

describe('building on the land', () => {
  it('starts with a valid farm where nothing overlaps', () => {
    const f = newFarm();
    expect(validFarm(f)).toBe(true);
    for (const t of f.things) expect(fits(f.things, f.land, t.kind, t, t.id), t.kind).toBe(true);
  });
  it('only builds on free tiles of your own land, at the right level, price and number', () => {
    const w = rich();
    const put = (kind: string, x: number, z: number, from = w, what?: string) => farmMove(from, { type: 'place', kind, what, at: { x, z } }, 0);
    expect(put('field', 1, 1)).toBe(w);
    expect(put('field', 15, 13)).toBe(w);
    expect(put('field', 18, 2)).toBe(w);
    expect(put('field', 12.5, 12)).toBe(w);
    expect(put('momo', 12, 12)).toBe(w);
    expect(put('palace', 12, 12)).toBe(w);
    expect(put('tree', 12, 12, w, 'walnut')).toBe(w);
    const good = put('field', 12, 12);
    expect(good.coins).toBe(w.coins - priceOf('field'));
    const poor = { ...w, coins: 0 };
    expect(put('field', 12, 12, poor)).toBe(poor);
    let many = w;
    for (let i = 0; i < 20; i++) many = place(many, 'field');
    expect(countOf(farm(many), 'field')).toBe(limit('field', 1));
  });
  it('can build one of everything, turn it, move it and sell what may go', () => {
    let w = grown(40, { things: newFarm().things.filter((t) => t.kind === 'path') });
    for (const kind of [...Object.keys(structures), 'field']) {
      const before = countOf(farm(w), kind);
      w = place(w, kind);
      expect(countOf(farm(w), kind), kind).toBe(before + 1);
      const { id } = last(w);
      const at = nearestFree(farm(w).things, farm(w).land, kind, { x: 5, z: 30, turn: 1 }, id)!;
      w = farmMove(w, { type: 'move', id, at }, 0);
      expect(last(w)).toMatchObject({ x: at.x, z: at.z, turn: 1 });
      const sold = farmMove(w, { type: 'remove', id }, 0);
      if (['house', 'barn', 'silo', 'board'].includes(kind)) expect(sold).toBe(w);
      else expect(sold.coins - w.coins).toBe(Math.floor(priceOf(kind) / 2));
    }
    expect(validFarm(farm(w))).toBe(true);
    expect(readFarm(JSON.parse(JSON.stringify(farm(w))))).toEqual(farm(w));
  });
  it('does not sell a field with a crop or a home with animals', () => {
    const w = rich();
    for (const t of farm(w).things.filter((q) => q.plant || q.animals)) expect(farmMove(w, { type: 'remove', id: t.id }, 0)).toBe(w);
  });
  it('sells land outward from the gate, next to land you have', () => {
    expect(land.filter((l) => l.cost === 0)).toHaveLength(firstLand.length);
    let w = rich();
    const next = land.findIndex((l) => l.level === 2);
    expect(farmMove(w, { type: 'land', plot: next }, 0)).toBe(w);
    w = rich({ xp: xpFor(30) });
    const farAway = 24;
    expect(farmMove(w, { type: 'land', plot: farAway }, 0)).toBe(w);
    for (const { plot } of land.map((l, plot) => ({ ...l, plot })).filter((l) => l.cost).sort((a, b) => a.level - b.level)) {
      expect(touching(farm(w).land, plot), 'plot ' + plot).toBe(true);
      const before = w.coins;
      w = farmMove(w, { type: 'land', plot }, 0);
      expect(w.coins).toBe(before - land[plot].cost);
    }
    expect(farm(w).land).toHaveLength(25);
  });
  it('charges once for each style and fence', () => {
    let w = rich();
    w = farmMove(w, { type: 'style', building: 'house', style: 'newari' }, 0);
    expect(w.coins).toBe(1e6 - 1500);
    w = farmMove(w, { type: 'style', building: 'house', style: 'village' }, 0);
    w = farmMove(w, { type: 'style', building: 'house', style: 'newari' }, 0);
    expect(w.coins).toBe(1e6 - 1500);
    expect(farm(w).style.house).toBe('newari');
    expect(farmMove(w, { type: 'style', building: 'well', style: 'newari' }, 0)).toBe(w);
    w = farmMove(w, { type: 'fence', style: 24 }, 0);
    w = farmMove(farmMove(w, { type: 'fence', style: 0 }, 0), { type: 'fence', style: 24 }, 0);
    expect(w.coins).toBe(1e6 - 1500 - 50);
    expect(farmMove(w, { type: 'fence', style: fences.length }, 0)).toBe(w);
  });
});

describe('the order board', () => {
  it('asks only for things the farm can have, and pays better than the market', () => {
    for (let lv = 1; lv <= 20; lv++) {
      const can = canMake(lv, new Set(['coop', 'watermill']), new Set(['apple']));
      expect(can).not.toContain('grass');
      expect(can).not.toContain('mango');
      for (let seed = 0; seed < 60; seed++) {
        const o = writeOrder(seed, lv, can, 0);
        const value = Object.entries(o.wants).reduce((n, [id, k]) => n + goods[id].sell * k, 0);
        expect(Object.keys(o.wants).every((id) => can.includes(id))).toBe(true);
        expect(o.coins).toBeGreaterThan(value);
        expect(o).toEqual(writeOrder(seed, lv, can, 0));
      }
    }
  });
  it('trades, pins up a new one, and makes you wait after turning one down', () => {
    let w = rich();
    const first = boardOf(farm(w), 0).orders;
    expect(first).toHaveLength(boardSize);
    w = { ...w, farm: { ...farm(w), stock: { ...first[1].wants } } };
    expect(farmMove({ ...w, farm: { ...farm(w), stock: {} } }, { type: 'deliver', order: 1 }, 0).coins).toBe(w.coins);
    const done = farmMove(w, { type: 'deliver', order: 1 }, 0);
    expect(done.coins - w.coins).toBe(first[1].coins);
    expect(farm(done).stock).toEqual({});
    expect(farm(done).orders[0]).toEqual(first[0]);
    expect(farm(done).orders[1]).not.toEqual(first[1]);
    const declined = farmMove(w, { type: 'decline', order: 2 }, 1000);
    expect(farm(declined).orders[2].at).toBe(91000);
    expect(farmMove(declined, { type: 'decline', order: 2 }, 2000)).toBe(declined);
  });
});

describe('saves', () => {
  it('gives each profile its own farm and counts its XP once', () => {
    const w = farmMove(initialWallet, { type: 'collect', ids: newFarm().things.map((t) => t.id) }, 100);
    expect(readWallet(JSON.stringify(initialWallet)).farm).toBeUndefined();
    expect(farm(w).xp).toBeGreaterThan(5);
    expect(totals({ ...initialProgress, timeXP: 90 }, 10)).toMatchObject({ xp: 100, level: 2 });
    expect(readWallet(JSON.stringify(w))).toEqual(w);
    for (const bad of [{ xp: -1 }, { stock: { gold: 1 } }, { things: [{ id: 0, kind: 'castle', x: 0, z: 0 }] }, { land: [99] }])
      expect(() => readWallet(JSON.stringify({ ...w, farm: { ...farm(w), ...bad } }))).toThrow();
  });
  it('moves an old farm across with nothing lost', () => {
    const beds = Array.from({ length: 60 }, (_, i) => (i % 3 ? { id: i % 25, readyAt: 5000 + i } : null));
    const stock = Array.from({ length: 43 }, (_, i) => i);
    const old = { version: 1 as const, xp: 1234, beds, yard: [{ id: 25, readyAt: 0 }, null, null, { id: 28, readyAt: 9 }, { id: 29, readyAt: 0 }, { id: 30, readyAt: 1 }, null, { id: 32, readyAt: 7 }], stock, fence: 8, ownedFences: [0, 3], barnLevel: 3 };
    const f = moveOldFarm(old);
    expect(validFarm(f)).toBe(true);
    expect(f.xp).toBe(1234);
    expect(countOf(f, 'field')).toBe(60);
    expect(f.things.filter((t) => t.plant)).toHaveLength(40);
    expect(f.things.filter((t) => t.kind === 'tree').map((t) => t.what)).toEqual(['apple', 'mango']);
    for (const kind of ['coop', 'cowshed', 'yakshed']) expect(countOf(f, kind)).toBe(1);
    expect(Object.values(f.stock).reduce((a, b) => a + b, 0)).toBe(stock.reduce((a, b) => a + b, 0));
    expect(f).toMatchObject({ fence: 8, barn: 3 });
    for (const t of f.things) expect(fits(f.things, f.land, t.kind, t, t.id)).toBe(true);
    const wallet = readWallet(JSON.stringify({ ...initialWallet, farm: old }));
    expect(wallet.farm).toEqual(f);
    const ids = f.things.filter((t) => t.plant).map((t) => t.id);
    expect(farm(farmMove({ ...wallet, farm: { ...f, silo: 12 } }, { type: 'collect', ids }, 1e6)).things.filter((t) => t.plant)).toHaveLength(0);
  });
  it('ignores moves that make no sense', () => {
    const w = rich();
    for (const a of [
      { type: 'sow', ids: [999], what: 'radish' },
      { type: 'sow', ids: [0], what: 'radish' },
      { type: 'sow', ids: [13], what: 'pineapple' },
      { type: 'animal', id: 0 },
      { type: 'cook', id: 0, what: 'wheatFlour' },
      { type: 'land', plot: 0 },
      { type: 'deliver', order: 9 },
      { type: 'move', id: 0, at: { x: 39, z: 39 } },
      { type: 'feed', ids: [0, 1, 2] },
    ] as FarmAction[]) expect(farmMove(w, a, 0), JSON.stringify(a)).toBe(w);
    expect(levelOf('nothing')).toBe(Infinity);
  });
  it('lists every recipe in exactly one station', () => {
    const all = Object.values(stations).flatMap((s) => Object.keys(s.recipes as Record<string, Recipe>));
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBeGreaterThan(65);
  });
});

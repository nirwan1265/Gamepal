import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bubbleMesh } from './bubbles';
import { crops, trees, type CropId, type TreeId } from './crops';
import { newFarm, validFarm, xpFor, type Farm, type Thing } from './farm';
import { fenceMesh } from './fenceMesh';
import { fences } from './fences';
import { goods } from './goods';
import { across, fits, land, landSides, middle, structures, tile } from './grid';
import { fieldMesh, landSign, lawnMesh, wildMesh } from './ground';
import { homes, type HomeId } from './homes';
import { iconModels } from './iconModels';
import { iconAt, iconOf, iconPixels, sheetColumns, sheets } from './icons';
import { neighbourFarm } from './neighbour';
import { cropMesh, treeMesh } from './plants';
import { aisleRoute, animalSpot, farmCamera, groundAt, onScreen, plotUnder, solidAt, thingAt, walkable } from './plot';
import { bubbleOf } from './renderer';
import { opensAt } from './ui/levels';

const thing = (f: Farm, kind: string) => f.things.find((t) => t.kind === kind)!;
const sound = (mesh: Float32Array) => mesh.length > 0 && mesh.length % 33 === 0 && mesh.every(Number.isFinite);
/** The widest a model reaches from its middle. */
const reach = (mesh: Float32Array) => {
  let [x, z] = [0, 0];
  for (let i = 0; i < mesh.length; i += 11) [x, z] = [Math.max(x, Math.abs(mesh[i])), Math.max(z, Math.abs(mesh[i + 2]))];
  return [x, z];
};

describe('tapping', () => {
  const [w, h] = [900, 500];
  const cam = farmCamera({ x: -17, z: 1 }, 0.5, 17, 0.74);
  it('finds the ground under a point on the screen, and the point again', () => {
    for (const [x, y] of [[450, 250], [200, 420], [700, 330]]) {
      const p = groundAt(cam, x, y, w, h)!;
      const back = onScreen(cam, p.x, 0, p.z, w, h)!;
      expect(back.x).toBeCloseTo(x, 4);
      expect(back.y).toBeCloseTo(y, 4);
    }
    expect(groundAt(farmCamera({ x: 0, z: 0 }, 0, 10, 0.2), 450, 0, w, h)).toBeUndefined();
  });
  it('picks each bed, home and building by what is seen of it', () => {
    const f = newFarm();
    for (const t of f.things.filter((q) => q.kind !== 'path')) {
      const m = middle(t.kind, t);
      const s = onScreen(cam, m.x, 0.1, m.z, w, h)!;
      if (s.x < 0 || s.x > w || s.y < 0 || s.y > h || t.kind === 'house' || t.kind === 'silo') continue; // the tank stands before these
      expect(thingAt(f, cam, s.x, s.y, w, h)?.kind, t.kind).toBe(t.kind);
    }
  });
  it('knows which square of land was tapped', () => {
    expect(plotUnder({ x: -24, z: -9 })).toBe(0);
    expect(plotUnder({ x: 20.5, z: 35.5 })).toBe(24);
    expect(plotUnder({ x: 23, z: 0 })).toBe(-1);
  });
});

describe('walking', () => {
  const f = newFarm();
  const free = walkable(f);
  it('leads from the bus through the gate to the house', () => {
    const way = aisleRoute({ x: -30.25, z: 3.8 }, { x: -20.2, z: 3.25 }, free);
    expect(way.length).toBeGreaterThan(5);
    for (const p of way.slice(0, -1)) expect(free(p.x, p.z), p.x + ', ' + p.z).toBe(true);
  });
  it('goes round buildings and fences, over beds and paths, and not onto wild land', () => {
    const at = (kind: string) => middle(kind, thing(f, kind));
    for (const kind of ['house', 'barn', 'well', 'coop']) expect(solidAt(f, at(kind).x, at(kind).z), kind).toBe(true);
    expect(free(at('field').x, at('field').z)).toBe(true);
    expect(free(-25, -8)).toBe(false); // the fence
    expect(free(-25, 3.2)).toBe(true); // the gap in it
    expect(free(0, 20)).toBe(false);
    expect(free(23, 10)).toBe(true); // the river bank outside
  });
  it('opens up when land is bought', () => {
    expect(walkable({ ...f, land: land.map((_, i) => i) })(0, 20)).toBe(true);
  });
  it('keeps every animal inside its home', () => {
    for (const kind of Object.keys(homes) as HomeId[])
      for (const turn of [0, 1]) {
        const t = { id: 3, kind, x: 5, z: 5, turn } as Thing;
        const m = middle(kind, t);
        const [w, d] = turn ? [homes[kind].size[1], homes[kind].size[0]] : homes[kind].size;
        for (let i = 0; i < homes[kind].room; i++)
          for (let s = 0; s < 40; s++) {
            const a = animalSpot(t, i, s);
            expect(Math.abs(a.x - m.x), kind).toBeLessThan((w * tile) / 2);
            expect(Math.abs(a.z - m.z), kind).toBeLessThan((d * tile) / 2);
          }
      }
  });
});

describe('fences', () => {
  it('run round the outside of your land only, with a way out on outer sides', () => {
    const sides = landSides([0, 1, 5, 6]);
    expect(sides).toHaveLength(8);
    expect(sides.filter((s) => s.outer)).toHaveLength(4);
    expect(landSides(land.map((_, i) => i))).toHaveLength(20);
  });
  it('are drawn in every style', () => {
    fences.forEach((name, i) => expect(sound(fenceMesh([0], i)), name).toBe(true));
  });
});

describe('models and pictures', () => {
  it('draw every crop at every stage, and every tree', () => {
    for (const id of Object.keys(crops) as CropId[]) for (let n = 0; n < 4; n++) expect(sound(cropMesh(id, n)), id + n).toBe(true);
    for (const id of Object.keys(trees) as TreeId[]) for (const ripe of [true, false]) expect(sound(treeMesh(id, ripe)), id).toBe(true);
    for (const mesh of [fieldMesh(true), fieldMesh(false), lawnMesh(), wildMesh(0), wildMesh(1), wildMesh(2), landSign(7, true), landSign(24, false)]) expect(sound(mesh)).toBe(true);
  });
  it('fit what is built onto its tiles, give or take an eave', () => {
    for (const [kind, { size }] of Object.entries(structures)) {
      const mesh = iconModels[iconOf(kind)].mesh();
      expect(sound(mesh), kind).toBe(true);
      const [x, z] = reach(mesh);
      expect(x, kind + ' width').toBeLessThan((size[0] * tile) / 2 + 0.45);
      expect(z, kind + ' depth').toBeLessThan((size[1] * tile) / 2 + 0.45);
    }
  });
  it('have a picture for everything, in sheets of the right size', () => {
    const ids = [...Object.keys(goods), ...Object.keys(structures).map((k) => iconOf(k)), ...Object.keys(trees).map((t) => iconOf('tree', t)), ...Object.values(homes).map((h) => h.animal), 'field', 'coin', 'star'];
    for (const id of ids) {
      expect(iconAt[id], id).toBeDefined();
      expect(iconModels[id], id).toBeDefined();
    }
    for (const sheet of ['goods', 'farm'] as const) {
      const file = new URL('../../assets/nepville/' + sheet + '.png', import.meta.url);
      expect(existsSync(file)).toBe(true);
      const png = readFileSync(file);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], sheet).toEqual([iconPixels * sheetColumns, iconPixels * Math.ceil(sheets[sheet].length / sheetColumns)]);
    }
  });
  it('put the right thing in the bubble', () => {
    const f = newFarm();
    const said = (kind: string) => bubbleOf(thing(f, kind), 1e6);
    expect([said('field'), said('tree'), said('coop'), said('well'), said('house')]).toEqual(['tomato', 'apple', 'egg', 'waterDrop', undefined]);
    for (const id of ['waterDrop', 'hungry', 'jholMomo']) expect(sound(bubbleMesh(id)), id).toBe(true);
  });
});

describe('visits and levels', () => {
  it('makes a sound farm for any name, the same one each time', () => {
    for (const name of ['Maya', 'Hari', 'x', '']) {
      const f = neighbourFarm(name);
      expect(neighbourFarm(name)).toEqual(f);
      expect(f.things.length).toBeGreaterThan(25);
      f.things.forEach((t) => expect(fits(f.things, f.land, t.kind, t, t.id), name + ' ' + t.kind).toBe(true));
    }
    const full = neighbourFarm('Pema', 30);
    expect(full.xp).toBe(xpFor(30));
    expect(validFarm({ ...full, things: full.things.filter((t) => !t.animals && !t.plant) })).toBe(true);
  });
  it('opens something at every level up to 16', () => {
    for (let lv = 2; lv <= 16; lv++) expect(opensAt(lv).length, 'level ' + lv).toBeGreaterThan(0);
    expect(across).toBe(40);
  });
});

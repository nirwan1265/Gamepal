import { expect, it } from 'vitest';
import { staff, roundsAt } from './healthCentre';
import { officers, station } from './station';
import { places } from './life';
import {
  gate,
  landing,
  spawn,
  marketLevel,
  terraceView,
  roadCenter,
  homesteads,
  gradeFactor,
} from './foothills';
import { floorHeight, travel } from './terrain';
import { arrival, nearby, placeNames, stores } from './life';
import { stops } from './highlands';
import { houseView, houses, onBuilding } from './village';
import { challenges } from './challenges';
import { readLook } from '../character/catalog';

it('starts on stone, descends the stairs and road and climbs back to the same landing', () => {
  expect(nearby(spawn)).toBe('Mountain gate');
  expect(floorHeight(spawn.x, spawn.z)).toBeCloseTo(landing);
  expect(travel(spawn, 0, -14).z).toBeGreaterThan(gate.z);
  let p = travel(spawn, 0, gate.foot - spawn.z + 0.1);
  expect(floorHeight(p.x, p.z)).toBeCloseTo(marketLevel);
  p = travel(p, 0, 8 - p.z);
  expect(p.z).toBeCloseTo(8);
  expect(floorHeight(p.x, p.z)).toBe(0);
  expect(travel(p, 0, spawn.z - p.z).z).toBeCloseTo(spawn.z);
});

it('walks off the landing and crosses the unfenced terrace beds in both directions', () => {
  const start = travel(spawn, terraceView.x - spawn.x, 0);
  expect(start.x).toBeCloseTo(terraceView.x);
  const low = travel(start, 0, -27 - start.z);
  expect(low.z).toBeCloseTo(-27);
  const high = travel(low, 0, -26);
  expect(high.z).toBeCloseTo(-53);
  expect(floorHeight(high.x, high.z)).toBeGreaterThan(landing);
  expect(travel(high, 0, 26).z).toBeCloseTo(-27);
});

it('keeps every game visit outside buildings and the children beside the home courts', () => {
  for (const h of houses) {
    const { x, z } = houseView(h);
    expect(onBuilding(x, z, 0.24), h.game.slug).toBe(false);
  }
  for (const game of challenges) {
    expect(nearby(arrival(game))).toBe(game);
  }
});

it('keeps fishing and riding out of Chautari and saves the shoe choice independently', () => {
  expect(stops).not.toContain('Horse race');
  expect(placeNames).not.toContain('Horse race');
  expect(placeNames).not.toContain('Fishing pier');
  expect(stores).toEqual(['Pahiran', 'Pangra Cycles']);
  expect(readLook('{"shoeColor":"#d03339"}').shoeColor).toBe('#d03339');
  expect(readLook('{}').shoeColor).toBe('Original');
});

it('keeps the market on the left and the village games and homes on the right looking downhill', () => {
  for (const h of houses) {
    const residential = h.game.kind === 'Outdoor' || h.game.slug === 'carrom';
    expect((h.x - roadCenter) * (residential ? -1 : 1)).toBeGreaterThan(10);
  }
  expect(homesteads.every((h) => h.x < roadCenter - 10)).toBe(true);
  for (const point of [
    station,
    places['Health centre'],
    places['Pangra Cycles'],
    places['Chiya Pasal'],
    places.Pahiran,
  ])
    expect(point.x).toBeGreaterThan(roadCenter + 10);
  expect(gradeFactor(gate.x, -32, 0, -1, 'walk')).toBeLessThan(1);
  expect(gradeFactor(gate.x, -32, 0, 1, 'walk')).toBe(1);
});

it('provides five police, two doctors and four nurses with unobstructed rounds', () => {
  expect(officers).toHaveLength(5);
  for (const frame of ['Male', 'Female']) {
    expect(staff.filter((s) => s.frame === frame && s.outfit === 'Lab coat')).toHaveLength(1);
    expect(staff.filter((s) => s.frame === frame && s.scrubs)).toHaveLength(2);
  }
  for (let i = 0; i < 160; i++) for (const p of roundsAt(i)) expect(onBuilding(p.x, p.z, 0.23)).toBe(false);
});

import { retailFront } from './retail';
import { mallGlass, showrooms } from './durbarMall';
import { street, monument } from './boulevard';
import { hotel, waterShow } from './soltini';
import { station } from './trafficPolice';
import { margLoop, margTraffic } from './jamalPath';
import { stairApproach, bays, banyan, busPark } from './transit';
import {
  along,
  roadLength,
  roadPose,
  trafficEnd,
  yatkhaTree,
  yatkhaDog,
  streetStops,
  streetAt,
  course,
  bridge,
} from './dallu';
import { squareX, squareZ, lakeViews, heritageStops, maru, monuments } from './oldTown';
import { describe, it, expect } from 'vitest';
import {
  atSoltini,
  avenueLocation,
  casinoDoor,
  enteringCasino,
  canRide,
  stairStart,
  fenceSpans,
  crossings,
  gateZ,
  palaceZ,
  fountainZ,
  trees,
  treeX,
  circleZ,
  destinations,
  shops,
  streetRoute,
  margX,
  hotelGate,
  hotelZ,
  mallDoor, enteringMall, mallApproach,
  pool,
  policeVans,
  policeBikes,
  lamps,
  beds,
  fountains,
} from './avenue';
import { canWalk, ground, type Point } from './hill';

function checkRoute(from: Point, to: Point) {
  const waypoints = streetRoute(from, to, canWalk);
  expect(waypoints.at(-1)).toEqual(to);
  let a = from,
    distance = 0;
  for (const b of waypoints) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    distance += d;
    for (let i = 0; i < d; i += 0.1) {
      const x = a.x + ((b.x - a.x) * i) / d,
        z = a.z + ((b.z - a.z) * i) / d;
      if (!canWalk(x, z)) throw new Error('Route blocked at ' + x + ',' + z);
    }
    a = b;
  }
  return distance;
}
describe('Durbar Marg', () => {
  it('exits the stair forecourt straight into Dallu and turns left at Mayalu for the statue', () => {
    for (let z = stairApproach.z; z < 230; z += 0.25) expect(canWalk(stairApproach.x, z)).toBe(true);
    expect(canWalk(13, 30)).toBe(false);
    const route = streetRoute(stairApproach, destinations[1], canWalk);
    expect(route).toContainEqual(lakeViews[7]);
    expect(route).toContainEqual({ x: margX + 5, z: 142 });
    checkRoute(stairApproach, destinations[1]);
    checkRoute(destinations[1], lakeViews[6]);
    // A repeated reference stops the frame loop when it consumes a zero-length leg.
    const back = streetRoute(destinations.at(-1)!, busPark, canWalk);
    expect(back.some((q, i) => q === back[i - 1])).toBe(false);
    checkRoute(destinations.at(-1)!, busPark);
    expect(canWalk(margX, 178)).toBe(false);
  });
  it('walks through the park gate to the east steps and keeps both bus bays clear', () => {
    checkRoute(busPark, stairApproach);
    checkRoute(stairApproach, busPark);
    for (const q of [banyan, ...bays]) expect(canWalk(q.x, q.z)).toBe(false);
    for (let z = 10; z <= 19; z += 0.25) expect(canWalk(busPark.x, z)).toBe(true);
    expect(canWalk(-6, 10.42)).toBe(true);
  });
  it('connects the bus stop to Soltini and only enters when moving into the doors', () => {
    checkRoute(destinations[0], casinoDoor);
    expect(avenueLocation(casinoDoor)).toBe('Soltini Casino');
    expect(atSoltini(casinoDoor)).toBe(true);
    expect(atSoltini(pool)).toBe(false);
    expect(atSoltini(hotelGate)).toBe(false);
    checkRoute(hotelGate, casinoDoor);
    const threshold = { x: margX + 37.9, z: casinoDoor.z };
    expect(canWalk(threshold.x, threshold.z)).toBe(true);
    expect(enteringCasino(threshold, 1)).toBe(true);
    expect(enteringCasino(threshold, -1)).toBe(false);
    expect(enteringCasino({ ...threshold, z: threshold.z - 3 }, 1)).toBe(false);
    expect(enteringCasino(casinoDoor, 1)).toBe(false);
  });
  it('allows a rental to reach the door and keeps both staircases on foot', () => {
    for (const p of streetRoute(destinations[0], casinoDoor, canWalk)) expect(canRide(p.z, p.x)).toBe(true);
    for (const x of [9.5, 13.35, 13.36, 17, 34]) {
      expect(canRide(casinoDoor.z, margX + x, false, true)).toBe(false);
      expect(canRide(casinoDoor.z, margX + x)).toBe(true);
    }
    expect(canRide(casinoDoor.z,margX+8,false,true)).toBe(true);
    expect(canRide(-0.01)).toBe(false);
    expect(canRide(stairStart, margX)).toBe(false);
    expect(canRide(gateZ, margX)).toBe(true);
  });
  it('connects every entrance and returns through the gate to the bus', () => {
    for (let i = 0; i < destinations.length; i++)
      checkRoute(destinations[i], destinations[(i + 1) % destinations.length]);
    expect(ground(palaceZ - 1, margX)).toBeCloseTo(2.24);
  });
  it('connects both sides of the roundabout and keeps the Soltini fountain perimeter walkable', () => {
    for (const x of [-27, 27]) checkRoute({ x: margX + x, z: circleZ }, destinations[0]);
    expect(canWalk(margX + 24, hotelZ)).toBe(false);
    expect(canWalk(margX + 24, hotelZ - 6.4)).toBe(true);
    expect(ground(hotelZ - 6.4, margX + 24)).toBeCloseTo(0.075);
    checkRoute({ x: margX + 24, z: hotelZ - 6.4 }, destinations[1]);
    checkRoute(pool, destinations[0]);
  });
  it('leaves full crossings through the median and a continuous path past the planters', () => {
    for (const z of fenceSpans) expect(canWalk(margX, z)).toBe(false);
    for (const z of crossings)
      for (let x = -12; x <= 12; x += 0.25) expect(canWalk(margX + x, z), [x, z].join()).toBe(true);
    for (const side of [-1, 1]) {
      for (const z of trees) {
        const openFrontage = side > 0 && (z === 277 || z === 285);
        expect(canWalk(margX + treeX(z) * side, z)).toBe(openFrontage);
      }
      for (let z = circleZ + 5; z < gateZ - 1; z += 0.25) expect(canWalk(margX + 11.55 * side, z)).toBe(true);
    }
  });
  it('faces the station across from the mall, with a clear route to each side', () => {
    const mall = shops.find((s) => s.name === 'Durbar Mall')!,
      station = shops.find((s) => s.name === 'Traffic Police')!;
    expect(mall.z).toBe(station.z);
    expect(station.x).toBeLessThan(margX);
    expect(shops.filter((s) => s.side > 0 && s.z > hotelGate.z).map((s) => s.sign)).toEqual([
      'CLOUD CUP',
      'DURBAR MALL',
    ]);
    expect(shops.filter((s) => s.side < 0 && s.name.startsWith('Gamepal')).map((s) => s.sign)).toEqual([
      'CLOTHING',
      'JEWELLERY',
      'SHOES',
      'WATCHES',
      'HATS',
    ]);
    for (const z of [...policeVans, ...policeBikes]) expect(canWalk(margX - 7.3, z)).toBe(false);
    for (const store of shops) {
      checkRoute(store, destinations[1]);
      checkRoute(lakeViews[7], store);
    }
    checkRoute(mall, station);
    checkRoute(station, destinations.at(-1)!);
  });
  it('allows entry from the crosswalk facing the glass doors', () => {
    for(let x=margX-4;x<mallDoor.x+1.3;x+=.1) expect(canWalk(x,mallDoor.z)).toBe(true);
    checkRoute(mallApproach, destinations[1]);
    expect(avenueLocation(mallApproach)).toBe('Durbar Mall');
    const threshold = {...mallDoor,x:mallDoor.x+1};
    expect(enteringMall(threshold,1)).toBe(true);
    expect(enteringMall(threshold,-1)).toBe(false);
    expect(enteringMall({...threshold,z:threshold.z+4},1)).toBe(false);
  });
  it('orders the showroom displays above the ground floor and builds finite street geometry', () => {
    expect(showrooms.map((q) => [q.floor, q.name])).toEqual([
      [2, 'MOTOR CARS'],
      [3, 'MOTORCYCLES'],
      [4, 'WATCHES'],
    ]);
    for (const make of [
      street,
      monument,
      hotel,
      waterShow,
      mallGlass,
      station,
      ...shops.map((shop) => () => retailFront(shop)),
    ]) {
      const mesh = make();
      expect(mesh.length).toBeGreaterThan(0);
      expect(mesh.length % 33).toBe(0);
      expect(mesh.every(Number.isFinite)).toBe(true);
    }
  });
  it('keeps the hotel gate open and separates it from the shared inner door', () => {
    for (let x = margX + 11; x < casinoDoor.x; x += 0.1) expect(canWalk(x, hotelGate.z)).toBe(true);
    expect(canWalk(margX + 14, hotelZ + 6.8)).toBe(true);
    for (const dz of [0, 5.8, 12.5]) expect(canWalk(margX + 14, hotelZ + dz)).toBe(false);
    expect(avenueLocation(hotelGate)).toEqual(hotelGate.name);
    expect(enteringCasino({ x: margX + 37.9, z: casinoDoor.z }, 0)).toBe(false);
    expect(enteringCasino(hotelGate, 1)).toBe(false);
  });
  it('carries both directions of traffic past the statue and turns through the last crossing', () => {
    const lanes = new Set<number>();
    let tip = 0;
    for (let d = 0; d < margLoop; d += 0.25) {
      const q = margTraffic(d),
        x = squareX + q.x,
        z = squareZ + q.z;
      if (z < 149) continue;
      if (!canWalk(x, z)) throw Error('Traffic meets an obstacle at ' + x + ',' + z);
      if (Math.abs(z - circleZ) < 0.15) lanes.add(Math.sign(x - margX));
      tip = Math.max(tip, z);
    }
    const a = margTraffic(0),
      b = margTraffic(margLoop);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
    expect(lanes.size).toBe(2);
    expect(tip).toBeCloseTo(gateZ - 4, 1);
  });
  it('keeps the island, street furniture and gardens solid', () => {
    expect(canWalk(margX, circleZ)).toBe(false);
    for (const x of [-7, 7]) expect(canWalk(margX + x, circleZ)).toBe(true);
    for (const z of lamps) expect(canWalk(margX, z)).toBe(false);
    for (const b of beds) expect(canWalk(margX + b.x, b.z)).toBe(false);
    for (const x of fountains) expect(canWalk(margX + x, fountainZ)).toBe(false);
  });
});

describe('Basantapur', () => {
  it.each(heritageStops)('links $name to Swayambhu in both directions', (p) => {
    checkRoute(destinations[0], p);
    checkRoute(p, destinations[0]);
  });
  it('closes the old shortcuts and follows the Dallu bends and gallis in both directions', () => {
    for (const z of [90, 170]) expect(canWalk(17, z)).toBe(false);
    const route = streetRoute(destinations[0], maru, canWalk);
    for (const point of course.slice(1, -1)) expect(route).toContainEqual({ x: point.x, z: point.z });
    expect(canWalk(bridge.x + 4.2, bridge.z)).toBe(false);
    for (const p of streetStops) {
      expect(streetAt(p.x, p.z)?.name).toEqual(p.name);
      checkRoute(destinations[0], p);
      checkRoute(p, maru);
      checkRoute(p, destinations[0]);
    }
  });
  it('leaves a continuous riding line through the gallis and both lanes of the river crossing', () => {
    for (let d = 0; d <= roadLength; d += 0.25) {
      const p = along(d);
      if (!canWalk(p.x, p.z) || !canRide(p.z, p.x)) throw new Error('Blocked at ' + d);
      if (d < trafficEnd)
        for (const side of [-1, 1]) {
          const lane = roadPose(d, 1.49 * side);
          if (!canWalk(lane.x, lane.z)) throw new Error('Traffic outside the street at ' + d);
        }
    }
    for (const p of [yatkhaDog, yatkhaTree]) expect(canWalk(p.x, p.z)).toBe(false);
    expect(canWalk(6.2, 3.2)).toBe(true); // cleared approach to the skate gate
    expect(canWalk(-6.31, 2.05)).toBe(false);
  });
  it('can resume travel from either side of the narrow lane', () => {
    const target = heritageStops.find((s) => s.name === 'Hanuman Dhoka')!;
    for (const offset of [-0.8, 0.8]) {
      const p = along(streetAt(streetStops[6].x, streetStops[6].z)!.distance, offset);
      checkRoute(p, target);
      checkRoute(p, destinations[0]);
    }
  });
  it('keeps the sacred cores clear and matches the climb to the upper step', () => {
    for (const [x, z] of monuments) expect(canWalk(x + squareX, z + squareZ)).toBe(false);
    expect(canWalk(squareX + 74, squareZ + 163.5)).toBe(true);
    expect(ground(squareZ + 163.5, squareX + 74)).toBeCloseTo(0.075 + 9 * 0.58);
    expect(canWalk(squareX + 92, squareZ + 160)).toBe(true);
  });
});

import { station, stationView, officers } from './station';
import { atGathering, gatherings, tableTurn } from './gatherings';
import { games } from '../data/games';
import { facing, houses, houseFront, enteredHouse, porch, doorway } from './village';
import { expect, it } from 'vitest';
import { freeSpot, moveWalkers, avatarDiameter } from './walking';
import { platform, floorHeight, stair, travel, tree } from './terrain';

it('crosses seven treads both ways and stops at the retaining wall',()=>{
  const top=travel({x:5,z:1},0,-6);
  expect(floorHeight(top.x,top.z)).toBeCloseTo(stair.count*stair.rise);
  const bottom=travel(top,0,6);
  expect(floorHeight(bottom.x,bottom.z)).toBe(0);
  expect(floorHeight(0,travel({x:0,z:1},0,-6).z)).toBe(0);
});
it('reports a trunk impact without crossing it even during a long move',()=>{
  const result=travel({x:tree.x+3,z:tree.z},-5,0);
  expect(result.bumped).toBe(true);
  expect(result.x-tree.x).toBeGreaterThanOrEqual(tree.radius+.26);
});

it('places every catalog game at a distinct house with a reachable front lane', () => {
  expect(houses.map(h => h.game.slug).sort()).toEqual(games.map(g => g.slug).sort());
  expect(new Set(houses.map(h => [h.x,h.z].join(','))).size).toBe(games.length);
  for(const h of houses){
    const dir=facing(h), lane = h.z + dir*5.7;
    // Approach Board Garden from the bridge and the upper street from the stairs.
    const street = h.game.kind === 'Card' ? -4.2 : 8.9;
    let p = h.game.kind==='Board' ? travel({x:0,z:20},0,13.5) : travel({x:5,z:5.8},0,street-5.8);
    p = travel(p,h.x-p.x,0);
    p = travel(p,0,lane-p.z);
    expect(p.x).toBeCloseTo(h.x);
    expect(p.z).toBeCloseTo(lane);
    const inside = travel(p,0,-6*dir);
    expect(enteredHouse(h.x,p.z,inside.z)).toBe(h);
    expect((inside.z-houseFront(h))*dir).toBeGreaterThan(-doorway.recess);
    expect(enteredHouse(h.x,inside.z,p.z)).toBeUndefined();
    const besideDoor = travel({x:h.x+1.6,z:lane},0,-6*dir);
    expect((besideDoor.z-houseFront(h))*dir).toBeGreaterThan(0);
    expect(floorHeight(besideDoor.x,besideDoor.z)-floorHeight(p.x,p.z)).toBeCloseTo(porch.rise);
  }
});


it('blocks a sprint into a stationary guest and leaves a path around them', () => {
  const spot = {x:0,z:8};
  const guest = { ...spot, vx:0, vz:0, bumped:false };
  const runner = { x:-2,z:8,vx:0,vz:0,bumped:false };
  const advance=(vx:number,vz:number)=>{
    for (let i=0;i<12;i++){
      runner.vx=vx; runner.vz=vz;
      moveWalkers([runner,guest],.05);
      expect(Math.hypot(runner.x-guest.x,runner.z-guest.z)).toBeGreaterThanOrEqual(avatarDiameter-.001);
    }
  };
  advance(7.8,0);
  expect(runner.x).toBeCloseTo(-avatarDiameter);
  advance(0,3);
  advance(7.8,0);
  expect(runner.x).toBeGreaterThan(guest.x);
  expect(guest).toMatchObject(spot);
  expect(freeSpot(spot,[guest])).not.toEqual(spot);
});

it('keeps outdoor play groups off the entry path of each card and board house', () => {
  expect(gatherings.map(t=>t.slug).sort()).toEqual(games.filter(g=>g.kind!=='Outdoor').map(g=>g.slug).sort());
  for(const t of gatherings){
    const h=houses.find(h=>h.game.slug===t.slug)!;
    expect(atGathering(t.x,t.z)).toBe(true);
    for(const seat of t.seats)expect(atGathering(seat.x,seat.z)).toBe(true);
    expect(atGathering(h.x,t.z)).toBe(false);
    expect(tableTurn(t,0).actor).not.toBe(tableTurn(t,3.4).actor);
  }
});

it('reaches the brick platform from the square and blocks the tall front wall',()=>{
  const start={x:tree.x+platform.half+platform.steps*platform.tread+.1,z:tree.z};
  const top=travel(start,-1.5,0);
  expect(floorHeight(top.x,top.z)).toBeCloseTo(platform.height);
  expect(travel(top,1.5,0).x).toBeCloseTo(start.x);
  const front=tree.z+platform.half;
  expect(travel({x:tree.x-1,z:front+1},0,-2).z).toBeGreaterThanOrEqual(front);
});

it('reaches the station steps from the Chungi lane and can pass the van on grass',()=>{
  const laneStart={x:-38,z:11.4};
  const lawn=travel(laneStart,0,6);
  const pastVan=travel(lawn,station.x-lawn.x,0);
  expect(pastVan.x).toBeCloseTo(station.x);
  expect(travel(pastVan,0,-8).z).toBeGreaterThan(station.z+8);
  const approach=travel(lawn,stationView.x-lawn.x,0);
  const lane=travel(approach,0,station.z-approach.z);
  const landing=travel(lane,-9,0);
  expect(landing.x).toBeGreaterThan(station.x);
  expect(floorHeight(landing.x,landing.z)).toBeCloseTo(.51);
  expect(officers.filter(p=>p.stick)).toHaveLength(3);
});

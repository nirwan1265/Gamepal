import { expect, it } from 'vitest';
import { arrival, nearby } from './life';
import { floorHeight, travel } from './terrain';
import { bounds, onBuilding } from './village';
import { highlands, penSize, gradeFactor, hillside, pens, stops, trailBridges } from './highlands';
import { course, finished, finishTime, jump, newRace, placing, runnerAt, tickRace } from './gallop';
import { freeSpot } from './walking';
import { animalMesh, herds } from './livestock';
import { farmland, landscape, forest, upperTrail } from './highlandMesh';

it('joins five times the original area to the village and keeps both farm bridges walkable',()=>{
  expect((bounds.east-bounds.west)*(bounds.south-bounds.north)).toBe(5*169*62.5);
  for(const x of trailBridges){
    const far=travel({x,z:22},0,48);
    expect(far.z).toBeCloseTo(70);
    expect(floorHeight(x,far.z)).toBe(3);
    expect(travel(far,0,-48).z).toBeCloseTo(22);
    expect(travel({x:x+3,z:22},0,10).z).toBeLessThanOrEqual(24);
  }
  expect(travel({x:52,z:40},14,0).x).toBeCloseTo(66);
});

it('keeps the directory, farm gates, temple, track and lakeshore connected on foot',()=>{
  for(const name of stops){
    const {x,z}=arrival(name);
    expect(freeSpot({x,z},[])).toEqual({x,z});
    expect(nearby({x,z})).toBe(name);
    expect(travel({x,z},0,4.8).z).toBeCloseTo(highlands[name].z);
  }
  for(const name of pens){
    const p=highlands[name];
    expect(travel(p,0,4).z).toBeCloseTo(p.z+4);
    expect(travel(p,0,20).z).toBeLessThan(p.z+penSize(name).depth);
  }
  let p={x:-40,z:22};
  for(const [x,z] of [[-40,51],[12,51],[12,124],[2,124],[2,153],[12,153],[12,236]]){
    p=travel(p,x-p.x,z-p.z);
    expect(p.x).toBeCloseTo(x);
    expect(p.z).toBeCloseTo(z);
  }
  expect(travel(p,0,12).z).toBeLessThan(238);
  expect(travel({x:76,z:124},0,107).z).toBeCloseTo(231);
  for(let z=course.start;z<=course.start+course.length;z++)
    for(const x of [39,42,45])expect(onBuilding(x,z,.3)).toBe(false);
});

it('builds finite meshes and populates each pasture',()=>{
  const animals=herds(15);
  const kinds=new Set(animals.map(a=>a.kind));
  expect(kinds.size).toBe(6);
  for(const build of [landscape,forest,farmland,upperTrail,...Array.from(kinds,kind=>()=>animalMesh(kind))]){
    const data=build();
    expect(data.length%33).toBe(0);
    expect(data.every(Number.isFinite)).toBe(true);
  }
});

it('ranks timed jumps, locks out repeated presses and settles the same across frame rates',()=>{
  for(const clears of [0,4,5]){
    const race=newRace();
    jump(race);
    expect(race.jumped).toBeLessThan(-3);
    for(const rail of course.hurdles.slice(0,clears)){
      tickRace(race,rail/course.speed-.5-race.time);
      jump(race);
      tickRace(race,.4);
      jump(race);
      expect(runnerAt(race).height).toBeGreaterThan(.9);
    }
    tickRace(race,30);
    expect(finished(race)).toBe(true);
    expect(race.cleared).toBe(clears);
    expect(placing(race)).toBe(clears===5?1:clears===4?2:3);
    expect(runnerAt(race).distance).toBeCloseTo(course.length);
  }
  const slow=newRace();
  while(!finished(slow))tickRace(slow,1/60);
  expect(finishTime(slow)).toBeCloseTo(18.25);
});

it('keeps all three grazing slopes walkable and slows uphill riders more than walkers',()=>{
  for(const name of ['Cow pasture','Goat farm','Yak pasture'] as const){
    const {x,z}=highlands[name];
    const {half,depth}=penSize(name);
    expect(half*2*depth).toBeGreaterThan(200);
    expect(hillside(x,z+11)-hillside(x,z)).toBeGreaterThan(2);
    expect(travel({x,z},0,11).z).toBeCloseTo(z+11);
    const walk=gradeFactor(x,z,0,1,'walk');
    expect(walk).toBeLessThan(1);
    expect(gradeFactor(x,z,0,1,'cycle')).toBeLessThan(walk);
    expect(gradeFactor(x,z,0,-1,'cycle')).toBe(1);
    expect(gradeFactor(x,z,1,0,'walk')).toBe(1);
    expect(gradeFactor(x,z,0,0,'walk')).toBe(1);
  }
});

it('places bus passengers within reach of the stop',()=>{
  expect(nearby(arrival('Bus stop'))).toBe('Bus stop');
});

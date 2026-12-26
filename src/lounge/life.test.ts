import { expect, it } from 'vitest';
import { initialWallet, readWallet, villagePurchase } from '../arcade/shop';
import { arrival, blocked, busAt, driveBus, initialTraffic, patrol, nearby, places, river, stores, swingAt, weather } from './life';
import { floorHeight, travel } from './terrain';
import { residents } from './ambient';

it('charges five play coins for tea and grants only one blessing per local day across reloads',()=>{
  const today=new Date(2026,11,25,23,59);
  const tomorrow=new Date(2026,11,26);
  const tea=villagePurchase(initialWallet,'tea');
  expect(tea.coins).toBe(initialWallet.coins-5);
  const empty={...tea,coins:4};
  expect(villagePurchase(empty,'tea')).toBe(empty);
  const first=villagePurchase(tea,'blessing',today,()=>.1);
  const saved=readWallet(JSON.stringify(first));
  expect(saved.coins).toBe(tea.coins+25);
  expect(villagePurchase(saved,'blessing',today,()=>0)).toBe(saved);
  const next=villagePurchase(saved,'blessing',tomorrow,()=>.9);
  expect(next.coins).toBe(saved.coins);
  expect(next.blessingDay).not.toBe(saved.blessingDay);
});

it('crosses the river only on the bridge',()=>{
  const start=arrival('Suspension bridge');
  const far=travel(start,0,13);
  expect(far.z).toBeCloseTo(33);
  expect(floorHeight(0,28)).toBeLessThan(0);
  expect(travel(far,0,-13).z).toBeCloseTo(start.z);
  expect(travel({x:4,z:start.z},0,13).z).toBeLessThanOrEqual(river.near);
});
it('walks from spawn to each market door and approaches from behind too',()=>{
  for(const name of stores){
    const target=places[name];
    const lane=travel({x:8,z:10},target.x-8,0);
    const door=travel(lane,0,-10);
    expect(nearby(door)).toBe(name);
    expect(door.z).toBeCloseTo(target.z+1.9,0);
    const rear=travel({x:target.x,z:-2.1},0,4);
    expect(rear.z).toBeCloseTo(target.z-1.9,0);
    expect(travel(arrival(name),0,-5).z).toBeCloseTo(target.z+1.9,0);
  }
});

it('coordinates the bus, passengers, patrol, shelter, weather and swing',()=>{
  expect(busAt(14).open).toBe(true);
  expect(busAt(25).open).toBe(false);
  expect(residents(14,0)).toHaveLength(9);
  expect(residents(23,0)).toHaveLength(7);
  expect(residents(43,1).slice(-4).every(p=>p.x>=22)).toBe(true);
  expect(weather(43).rain).toBe(1);
  expect(weather(600).day).toBe(1);
  expect(weather(660).day).toBeCloseTo(.16);
  expect(weather(720).day).toBe(1);
  const stop=patrol(31);
  expect(Math.hypot(stop.x+12,stop.z-14)).toBeLessThan(4.3);
  for(let t=0;t<66;t++)expect(blocked(patrol(t).x,patrol(t).z,.24)).toBe(false);
  expect(swingAt(.7).y).toBeGreaterThan(swingAt(0).y);
});

it('takes the hill road over a flat walkable bridge with guarded edges',()=>{
  const end=travel({x:51,z:19.15},16,0);
  expect(end.x).toBeCloseTo(67);
  expect(floorHeight(59,19.15)).toBe(0);
  expect(travel({x:59,z:19.15},0,6).z).toBeLessThan(22);
  const ride=Array.from({length:440},(_,i)=>busAt(i/10));
  expect(ride.some(p=>p.x>53&&p.x<65&&p.visible)).toBe(true);
  expect(ride.find(p=>!p.visible)!.x).toBeGreaterThan(118);
});

it('brakes before the pier crossing, honks intermittently and waits for everyone',()=>{
  const crossing={x:91,z:19.15};
  const side={x:91,z:21.2};
  let traffic=initialTraffic;
  for(let i=0;i<180;i++)traffic=driveBus(traffic,.25,[crossing]);
  const stopped=busAt(traffic.time).x;
  expect(stopped).toBeGreaterThan(85);
  expect(stopped+3.47).toBeLessThan(crossing.x);
  let honks=0;
  for(let i=0;i<90;i++){
    traffic=driveBus(traffic,.1,[side,crossing]);
    expect(busAt(traffic.time).x).toBe(stopped);
    if(traffic.honk)honks++;
  }
  expect(honks).toBeGreaterThanOrEqual(2);
  expect(honks).toBeLessThanOrEqual(3);
  for(let i=0;i<20;i++)traffic=driveBus(traffic,.1,[side]);
  expect(busAt(traffic.time).x).toBeGreaterThan(95);
  expect(traffic.waiting).toBe(0);
});

it('keeps the passenger stop after an approach delay',()=>{
  let traffic=initialTraffic;
  for(let i=0;i<140;i++)traffic=driveBus(traffic,.1,[{x:-40,z:19.15}]);
  expect(traffic.waiting).toBeGreaterThan(0);
  for(let i=0;i<100;i++)traffic=driveBus(traffic,.1,[]);
  const bus=busAt(traffic.time);
  expect(bus.open).toBe(true);
  expect(residents(24,0,bus)).toHaveLength(9);
});

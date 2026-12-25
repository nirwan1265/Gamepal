import { expect, it } from 'vitest';
import { initialWallet, readWallet, villagePurchase } from '../arcade/shop';
import { arrival, blocked, busAt, patrol, places, river, stores, swingAt, weather } from './life';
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

it('crosses the river only on the bridge and walks to every shop from both sides',()=>{
  const start=arrival('Suspension bridge');
  const far=travel(start,0,13);
  expect(far.z).toBeCloseTo(33);
  expect(floorHeight(0,28)).toBeLessThan(0);
  expect(travel(far,0,-13).z).toBeCloseTo(start.z);
  expect(travel({x:4,z:start.z},0,13).z).toBeLessThanOrEqual(river.near);
  for(const name of stores){
    const target=places[name];
    const lane=travel(far,target.x,0);
    expect(travel(lane,0,4).z).toBeCloseTo(34.2,0);
    expect(travel(arrival(name),0,-5).z).toBeCloseTo(37.9,0);
  }
});

it('coordinates the bus, passengers, patrol, shelter, weather and swing',()=>{
  expect(busAt(14).open).toBe(true);
  expect(busAt(25).open).toBe(false);
  expect(residents(14,0)).toHaveLength(9);
  expect(residents(23,0)).toHaveLength(7);
  expect(residents(43,1).slice(-4).every(p=>p.x>=22)).toBe(true);
  expect(weather(43).rain).toBe(1);
  expect(weather(90).day).toBeLessThan(.1);
  const stop=patrol(31);
  expect(Math.hypot(stop.x+12,stop.z-14)).toBeLessThan(4.3);
  for(let t=0;t<66;t++)expect(blocked(patrol(t).x,patrol(t).z,.24)).toBe(false);
  expect(swingAt(.7).y).toBeGreaterThan(swingAt(0).y);
});

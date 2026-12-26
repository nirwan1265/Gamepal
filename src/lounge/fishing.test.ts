import {expect,it} from 'vitest';
import { fishingWallet,initialWallet,readWallet } from '../arcade/shop';
import { aimPoint, cooldown, hooked, targets,fishTypes,fishing,spearRound,swimming,thrust } from './fishing';
import { arrival,nearby } from './life';
import { travel,floorHeight } from './terrain';

it('walks out from Volleyball, stops at the edge and returns to land',()=>{
  const start=arrival('Fishing pier');
  expect(nearby(start)).toBe('Fishing pier');
  const end=travel({x:91,z:10},0,23);
  expect(end.z).toBeGreaterThan(28);
  expect(end.z).toBeLessThan(28.7);
  expect(floorHeight(end.x,end.z)).toBeCloseTo(.06);
  expect(travel(end,0,-9).z).toBeLessThan(20);
  expect(travel({x:97,z:23},0,5).z).toBeLessThanOrEqual(24);
});

it('charges once for five minutes and credits each timed reel once, even on reload',()=>{
  const poor={...initialWallet,coins:4};
  expect(fishingWallet(poor,'start',0,()=>0)).toBe(poor);
  let wallet=fishingWallet({...poor,coins:5},'start',0,()=>.3);
  expect(wallet.coins).toBe(0);
  expect(fishingWallet(wallet,'start',10,()=>0)).toBe(wallet);
  const spots=targets(wallet.cast!);
  for(const value of [5,25]){
    const spot=spots.find(t=>t.value===value&&t.start>(value===5?0:12000))!;
    expect(spot.end-spot.start).toBe(value===5?3000:1000);
    const now=spot.start+100;
    wallet=fishingWallet(wallet,{x:spot.x,y:spot.y},now,()=>0);
    expect(hooked(wallet.cast!,now+179)).toBe(false);
    expect(hooked(wallet.cast!,now+180)).toBe(true);
    wallet=readWallet(JSON.stringify(wallet));
    wallet=fishingWallet(wallet,'reel',now+450,()=>0);
    expect(fishingWallet(wallet,'reel',now+451,()=>0)).toBe(wallet);
    expect(fishingWallet(wallet,spot,now+4999,()=>0)).toBe(wallet);
    expect(cooldown(wallet.cast!,now+5000)).toBe(0);
  }
  expect(wallet.coins).toBe(30);
  expect(fishingWallet(wallet,'finish',299999,()=>0)).toBe(wallet);
  expect(fishingWallet(wallet,'finish',300000,()=>0).cast).toBeUndefined();
});

it('requires aim, landing before expiry and a timely downward pull',()=>{
  const w=fishingWallet(initialWallet,'start',0,()=>.2);
  const spot=targets(w.cast!)[0];
  expect(aimPoint(-.1,-.3).x).toBeLessThan(.5);
  expect(aimPoint(.1,-.3).y).toBeLessThan(aimPoint(.1,-.1).y);
  for(const [point,at,delay] of [[{x:0,y:0},spot.start,300],[spot,spot.end-100,300],[spot,spot.start,1600]] as const){
    const cast=fishingWallet(w,point,at,()=>0);
    expect(fishingWallet(cast,'reel',at+delay,()=>0).coins).toBe(w.coins);
  }
});
it('refunds a pending old cast once and prevents reeling after the session expires',()=>{
  const migrated=readWallet(JSON.stringify({...initialWallet,cast:{end:50,roll:.12}}));
  expect(migrated.coins).toBe(initialWallet.coins+5);
  expect(readWallet(JSON.stringify(migrated))).toEqual(migrated);
  const r={start:0,seed:1,silver:0,gold:0,line:{x:.5,y:.3,time:299600,value:25}};
  const w={...initialWallet,cast:r};
  expect(hooked(r,299990)).toBe(true);
  expect(fishingWallet(w,'reel',300000,()=>0)).toBe(w);
});
it('hits visible fish once, enforces recovery and stops scoring at one minute',()=>{
  const r=spearRound(12,10);
  const fish=swimming(r,1010).find(f=>f.x>0&&f.x<1)!;
  const hit=(time:number)=>thrust(r,time,fish.x,fish.y,800,340);
  hit(1010);
  expect(r.points).toBe(fishTypes[fish.kind].points);
  expect(swimming(r,1010).some(f=>f.id===fish.id)).toBe(false);
  hit(1110);
  hit(10+fishing.duration);
  expect(r.strike?.time).toBe(1010);
  expect(r.taken.size).toBe(1);
});

it('uses faster crossings for each tier and keeps gold rare',()=>{
  const r=spearRound(746,0);
  const tiers=fishTypes.map((_,i)=>r.school.filter(f=>f.kind===i));
  expect(tiers[3].length).toBeLessThan(tiers[0].length);
  for(let i=1;i<tiers.length;i++){
    expect(fishTypes[i].speed).toBeGreaterThan(fishTypes[i-1].speed);
  }
  const seen=new Set<number>();
  for(let t=0;t<fishing.duration;t+=150){
    for(const f of swimming(r,t)){
      if(f.x<.1||f.x>.9||seen.has(f.kind))continue;
      const before=r.points;
      thrust(r,t,f.x,f.y,720,280);
      if(r.points===before)continue;
      expect(r.points-before).toBe(fishTypes[f.kind].points);
      seen.add(f.kind);
    }
  }
  expect(seen.size).toBe(4);
});

it('can collect all sixteen varieties and retains rod catches after settlement',()=>{
  const kinds=new Set<number>();
  for(let seed=0;seed<16;seed++){
    for(const f of spearRound(seed,0).school){
      expect(Math.floor(f.species/4)).toBe(f.kind);
      kinds.add(f.species);
    }
  }
  expect(kinds.size).toBe(16);
  const w=fishingWallet(initialWallet,'start',0,()=>.12);
  const spot=targets(w.cast!)[0];
  const cast=fishingWallet(w,spot,spot.start,()=>0);
  const caught=fishingWallet(cast,'reel',spot.start+300,()=>0);
  const done=fishingWallet(caught,'finish',300000,()=>0);
  expect(readWallet(JSON.stringify(done)).rodBook).toEqual({[spot.species]:1});
});

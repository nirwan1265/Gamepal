import { expect, it } from 'vitest';
import { advance, aim, flick, makeRound, period, sweetSpot, tap, swing, biyoView, tossHeight, windowSize, onTarget } from './challenges';
import { travel, floorHeight } from './terrain';

it('crosses the east bridge both ways and stops at the banks',()=>{
  const start={x:51,z:8.9};
  const end=travel(start,16,0);
  expect(end.x).toBeCloseTo(67);
  expect(floorHeight(59,8.9)).toBeCloseTo(-.44);
  expect(travel(end,-16,0).x).toBeCloseTo(51);
  expect(travel({...start,z:7},16,0).x).toBeLessThanOrEqual(53);
  expect(travel({x:59,z:8.9},0,4).z).toBeLessThan(10.3);
});
it('scores one timed hit, including catches and misses',()=>{
  for(const [t,score,reason] of [[0,68,'Past the catcher'],[-.1,0,'Caught!'],[-.6,0,'Too early']] as const){
    const r=makeRound('Dandi Biyo');
    swing(r,1);advance(r,period(r)+t);swing(r,1);advance(r,2);swing(r,1);
    expect(r).toMatchObject({phase:'done',score,reason});
  }
});
it('speeds up Chungi and preserves the streak on a drop',()=>{
  const r=makeRound('Chungi');
  tap(r);
  for(let n=0;n<12;n++){advance(r,period(r));tap(r);}
  expect(period(r)).toBeLessThan(.8);
  advance(r,1);
  expect(r).toMatchObject({phase:'done',score:12});
});
it('uses flick direction and speed and identical physics across frame rates',()=>{
  function shoot(dx:number,v:number,dt:number){
    const r=makeRound('Guchha');
    aim(r,dx,100,v);flick(r);
    for(let i=0;i<5/dt;i++)advance(r,dt);
    expect(r.phase).toBe('done');
    return r.score;
  }
  expect(shoot(0,0,.1)).toBe(0);
  expect(shoot(0,2,.1)).toBeGreaterThan(0);
  expect(shoot(0,2,.1)).toBe(shoot(0,2,1/60));
  expect(shoot(200,2,.1)).toBe(0);
});
it('can beat the Guchha target with an angled carom',()=>{
  const r=makeRound('Guchha');
  aim(r,4,100,1.5);flick(r);advance(r,4);
  expect(r.score).toBeGreaterThan(1);
  expect(r.score).toBe(r.balls.filter(b=>b.out).length);
});

it('clears the catcher at both edges of the gold timing zone',()=>{
  for(const sign of [-1,1]){
    const r=makeRound('Dandi Biyo');
    swing(r,1);advance(r,period(r)+sign*sweetSpot(r));swing(r,1);advance(r,2);
    expect(r.score).toBeGreaterThan(45);
  }
});

it('aligns the sight and descending biyo for different launch speeds and rewards spin and strike power',()=>{
  function hit(power:number,side:number,strength:number){
    const r=makeRound('Dandi Biyo');
    swing(r,power,side);
    advance(r,period(r));
    expect(tossHeight(r)).toBeCloseTo(biyoView.eye-biyoView.depth*Math.tan(biyoView.tilt));
    swing(r,strength);advance(r,2);
    return r;
  }
  const plain=hit(.4,0,1),fast=hit(1,1,1);
  expect(fast.spin).toBeGreaterThan(plain.spin);
  expect(fast.score).toBeGreaterThan(plain.score);
  expect(fast.score).toBeGreaterThan(hit(1,1,.5).score);
  expect(hit(1,-1,1).spin).toBe(-fast.spin);
});

it('requires a chase on a wide kick, and shrinks the center with experience',()=>{
  for(const sign of [-1,1]){
    const r=makeRound('Chungi');
    const start=sweetSpot(r)/windowSize(r);
    tap(r);advance(r,period(r)+sign*.2);tap(r);
    expect(Math.sign(r.landingX)).toBe(sign);
    expect(onTarget(r)).toBe(false);
    const miss={...r};
    advance(miss,period(miss));tap(miss);
    expect(miss.reason).toBe('Out of reach');
    r.axis=sign;
    advance(r,Math.abs(r.landingX)/3.4);r.axis=0;
    advance(r,period(r)-r.age);tap(r);
    expect(r.score).toBe(2);
    expect(onTarget(r)).toBe(true);
    expect(sweetSpot(r)/windowSize(r)).toBeLessThan(start);
  }
});

it('keeps long runs recoverable even after repeated wide kicks toward the boundary',()=>{
  const r=makeRound('Chungi');
  tap(r);
  for(let i=0;i<55;i++){
    const delta=r.landingX-r.playerX;
    r.axis=Math.sign(delta);
    advance(r,Math.abs(delta)/3.4);
    r.axis=0;
    advance(r,period(r)-r.age+windowSize(r)*.98);
    tap(r);
    expect(r.score).toBe(i+1);
  }
});

it('keeps the biyo visible when both tips are aligned with the Z axis',async()=>{
  const {villageMesh}=await import('./mesh');
  const m=villageMesh();
  m.branch([0,0,0],[0,0,.2],.07,.014,'#FFCC40');
  const vertices=m.vertices();
  expect(vertices.every(Number.isFinite)).toBe(true);
  expect(Math.hypot(...vertices.slice(3,6))).toBeCloseTo(1);
});

it('scores swipe intersections and keeps the juggling animation independent of the ring timer',async()=>{
  const {cutsRing,nextRing,ringShape,ringLifetime}=await import('./challenges');
  expect(cutsRing(0,50,100,50,48,50,15)).toBe(true);
  expect(cutsRing(0,10,100,10,48,50,15)).toBe(false);
  expect(cutsRing(48,50,48,50,48,50,15)).toBe(false);
  const round=makeRound('Chungi');round.slash=true;tap(round);
  const first=ringShape(round,320,210);nextRing(round);round.score=10;
  const later=ringShape(round,320,210);
  expect(later.x).not.toBe(first.x);expect(later.radius).toBeLessThan(first.radius);
  expect(ringLifetime(10)).toBeLessThan(ringLifetime(0));
  advance(round,1.4);expect(round.phase).toBe('play');
  advance(round,1);expect(round.phase).toBe('done');expect(round.score).toBe(10);
});

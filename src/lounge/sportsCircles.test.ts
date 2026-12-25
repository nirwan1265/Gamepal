import { residentCount } from './ambient';
import { expect, it } from 'vitest';
import { villageCrowd } from './crowd';
import { gatherings } from './gatherings';
import { circles, crowdSize, paddlePosition, rallyAt } from './sportsCircles';

it('gives every table seat and every sports participant a different wardrobe',()=>{
  const ids=gatherings.flatMap(t=>t.seats.map(s=>s.model));
  for(const c of circles)for(let i=0;i<c.count;i++)ids.push(c.first+i);
  expect(new Set(ids).size).toBe(ids.length);
  expect(Math.max(...ids)).toBe(crowdSize-1);
  const looks=villageCrowd([]);
  expect(new Set(looks.map(l=>l.outfit+'/'+l.fabric)).size).toBe(ids.length+residentCount);
});

it('keeps five outlets around a moving central football defender',()=>{
  const first=rallyAt('football',0),later=rallyAt('football',.93);
  expect(first.players).toHaveLength(6);
  expect(first.players.slice(0,5).map(p=>Math.hypot(p.x,p.z))).toEqual(Array(5).fill(expect.closeTo(2.05)));
  expect(first.players[5].x).not.toBeCloseTo(later.players[5].x);
  expect(first.players[0].touch).toBe(1);
  expect(later.players[2].touch).toBe(1);
  expect(rallyAt('football',.93-1e-6).ball.x).toBeCloseTo(later.ball.x);
});

it('lets one of the four volleyball players retrieve a missed pass and rejoin the circle',()=>{
  const start=rallyAt('volleyball',0);
  const miss=8*1.24;
  const loose=rallyAt('volleyball',miss+1.98);
  expect(start.players).toHaveLength(4);
  expect(loose.ball.y).toBeCloseTo(.15);
  expect(Math.hypot(loose.players[1].x-loose.ball.x,loose.players[1].z-loose.ball.z)).toBeLessThan(.3);
  expect(rallyAt('volleyball',miss+4.8).players[1].x).toBeCloseTo(start.players[1].x);
  expect(rallyAt('volleyball',miss+4.8-1e-5).ball.z).toBeCloseTo(start.ball.z);
});

it('bounces the table tennis ball on the receiving half and connects both paddles',()=>{
  for(let turn=0;turn<2;turn++){
    const rally=rallyAt('table-tennis',turn*.88);
    expect(rally.players).toHaveLength(2);
    expect(rally.ball).toEqual(paddlePosition(rally.players[turn]));
    const bounce=rallyAt('table-tennis',(turn+.74)*.88).ball;
    expect(bounce.y).toBeCloseTo(.87);
    expect(Math.sign(bounce.x)).toBe(turn===0?1:-1);
  }
});

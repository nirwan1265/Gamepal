import { describe,it,expect } from 'vitest';
import { CarromSimulation } from './physics';
import type { Disc } from './engine';
const disc=(id:string,x:number,y:number,vx=0,vy=0,kind:Disc['kind']='white'):Disc=>({id,x,y,vx,vy,kind,pocketed:false});
function run(input:Disc[],seconds:number){const sim=new CarromSimulation(input);for(let i=0;i<Math.round(seconds*240);i++)sim.tick();return sim.snapshot();}
describe('Planck carrom physics',()=>{
  it('transfers momentum on head-on and glancing contacts',()=>{
    const straight=run([disc('a',400,500,600),disc('b',450,500)],.1);
    expect(straight[1].vx).toBeGreaterThan(400);expect(Math.abs(straight[1].vy)).toBeLessThan(.01);
    const glance=run([disc('a',400,500,600),disc('b',450,520)],.1);
    expect(glance[1].vy).toBeGreaterThan(50);expect(glance[0].vy).toBeLessThan(-50);
  });
  it('heavier striker follows through and loses collision energy',()=>{
    const out=run([disc('s',400,500,600,0,'striker'),disc('m',455,500)],.1);
    expect(out[0].vx).toBeGreaterThan(100);expect(out[1].vx).toBeGreaterThan(out[0].vx);
    const energy=2.8*(out[0].vx**2+out[0].vy**2)+out[1].vx**2+out[1].vy**2;
    expect(energy).toBeLessThan(2.8*600**2);
  });
  it('keeps maximum-speed striker from passing through a piece',()=>{
    const out=run([disc('s',300,500,1800,0,'striker'),disc('m',400,500)],.08);
    expect(out[1].vx).toBeGreaterThan(500);expect(out[0].x).toBeLessThan(out[1].x);
  });
  it('friction stops a free disc and greater speed travels farther',()=>{
    const slow=run([disc('a',300,500,100)],2)[0],fast=run([disc('a',300,500,200)],2)[0];
    expect(slow.vx).toBe(0);expect(fast.vx).toBe(0);expect(fast.x).toBeGreaterThan(slow.x+60);
  });
  it('produces the same physical result at 30, 60 and 120 render Hz',()=>{
    const results=[30,60,120].map(hz=>{const sim=new CarromSimulation([disc('a',300,500,300),disc('b',450,510)]);for(let i=0;i<hz;i++)sim.advance(1/hz);return sim.snapshot();});
    expect(results[0]).toEqual(results[1]);expect(results[1]).toEqual(results[2]);
  });
});

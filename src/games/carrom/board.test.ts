import { describe, expect, it } from 'vitest';
import { protectedPiece } from './board';
import { createCarrom, directShotBlock, launch, resting, type Disc } from './engine';
import { CarromSimulation } from './physics';

const piece=(x:number,y:number,id='target'):Disc=>({id,kind:'white',x,y,vx:0,vy:0,pocketed:false});
const rotate=(x:number,y:number,side:number):[number,number]=>{for(let i=0;i<side;i++)[x,y]=[1000-y,x];return [x,y];};

describe('Protected baseline and arrow house rule',()=>{
  it('includes touching edges and own arrows but not opposite arrows',()=>{
    expect(protectedPiece([500,808],18,0)).toBe(true);
    expect(protectedPiece([500,807],18,0)).toBe(false);
    expect(protectedPiece([500,940],18,0)).toBe(true);
    expect(protectedPiece([250,750],18,0)).toBe(true);
    expect(protectedPiece([750,750],18,0)).toBe(true);
    expect(protectedPiece([250,250],18,0)).toBe(false);
  });
  it('rejects direct baseline and arrow hits for each of four seats',()=>{
    for(let side=0;side<4;side++)for(const [x,y] of [[650,850],[550,920],[325,675]]){
      const g=createCarrom(['A','B','C','D']);g.current=side;
      g.discs=[piece(...rotate(x,y,side))];
      const a=Math.atan2(y-850,x-500)+side*Math.PI/2;
      expect(directShotBlock(g,.5,a)?.id).toBe('target');
      expect(()=>launch(g,.5,a,.5)).toThrow('Protected piece');
    }
  });
  it('uses opposite seat for the second singles player',()=>{
    const g=createCarrom(['A','B']);g.current=1;g.discs=[piece(350,150)];
    expect(()=>launch(g,.5,Math.PI,.5)).toThrow('Protected piece');
  });
  it('allows another piece first and ignores pocketed pieces',()=>{
    const g=createCarrom(['A','B']);g.discs=[piece(325,675),piece(420,770,'first')];
    expect(directShotBlock(g,.5,-3*Math.PI/4)).toBeUndefined();
    expect(()=>launch(g,.5,-3*Math.PI/4,.6)).not.toThrow();
    g.discs[1].pocketed=true;
    expect(directShotBlock(g,.5,-3*Math.PI/4)?.id).toBe('target');
    g.discs[0].pocketed=true;
    expect(directShotBlock(g,.5,-3*Math.PI/4)).toBeUndefined();
  });
  it('allows an actual far-cushion rebound into a protected piece',()=>{
    const g=createCarrom(['A','B']);g.discs=[piece(500,920)];
    expect(()=>launch(g,.5,Math.PI/2,1)).toThrow('Protected piece');
    const sim=new CarromSimulation(launch(g,.5,-Math.PI/2,1));let ds=sim.snapshot(),maxTravel=0;
    for(let i=0;i<5000&&!resting(ds);i++){sim.tick();ds=sim.snapshot();maxTravel=Math.max(maxTravel,Math.hypot(ds[0].x-500,ds[0].y-920));}
    expect(maxTravel).toBeGreaterThan(10);
    expect(resting(ds)).toBe(true);
  });
});

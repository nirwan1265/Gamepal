import { describe,it,expect } from 'vitest';
import { chooseShot,simulateShot } from './computer';
import { canPlace,createCarrom,directShotBlock,launch,strikerPosition,type Disc } from './engine';
import { aimPreview } from './aim';
const rng=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const disc=(x:number,y:number,id='piece'):Disc=>({id,kind:'white',x,y,vx:0,vy:0,pocketed:false});
describe('Carrom aim preview',()=>{
  it('shows a straight hit and glancing hit normal, not the incoming direction',()=>{
    const straight=aimPreview([disc(500,500)],[500,850],-Math.PI/2);
    expect(straight.end[1]).toBeCloseTo(542);expect(straight.direction![1]).toBeCloseTo(-1);
    const cut=aimPreview([disc(520,500)],[500,850],-Math.PI/2);
    expect(cut.direction![0]).toBeCloseTo(20/42);expect(cut.direction![1]).toBeLessThan(0);
  });
  it('ignores pocketed pieces and stops at the first contact or cushion',()=>{
    const hidden={...disc(500,700,'hidden'),pocketed:true};
    expect(aimPreview([disc(500,500,'far'),disc(500,600,'near'),hidden],[500,850],-Math.PI/2).target?.id).toBe('near');
    expect(aimPreview([disc(500,500)],[500,850],Math.PI/2).target).toBeUndefined();
    expect(aimPreview([],[500,850],0).end[0]).toBe(956);
  });
});
describe('Carrom computers',()=>{
  for(const level of ['easy','medium','hard'] as const) it(`${level} chooses legal shots on every singles/doubles side without mutation`,async()=>{
    for(const count of [2,4])for(let current=0;current<count;current++) {
      const g=createCarrom(Array.from({length:count},(_,i)=>`${i}`));g.current=current;
      const before=JSON.stringify(g);
      const shot=await chooseShot(g,level,rng(42));
      expect(canPlace(g,...strikerPosition(g,shot.offset))).toBe(true);
      expect(directShotBlock(g,shot.offset,shot.angle)).toBeUndefined();
      expect(shot.power).toBeGreaterThan(0);expect(shot.power).toBeLessThanOrEqual(1);
      expect(launch(g,shot.offset,shot.angle,shot.power)).toHaveLength(20);
      expect(JSON.stringify(g)).toBe(before);
    }
  },20000);
  it('Hard simulation settles and keeps all nineteen pieces across several turns',async()=>{
    let g=createCarrom(['You','Computer']);const random=rng(7);
    for(let i=0;i<6 && g.winner===undefined;i++) {
      const shot=await chooseShot(g,'hard',random);
      g=simulateShot(g,shot);
      expect(g.discs).toHaveLength(19);expect(new Set(g.discs.map(d=>d.id)).size).toBe(19);
      expect(g.discs.every(d=>Number.isFinite(d.x) && Number.isFinite(d.y) && d.vx===0 && d.vy===0)).toBe(true);
    }
  },20000);
  it('Hard pockets a clear own piece and resolves a winning board through physics',async()=>{
    const g=createCarrom(['A','B']);g.queen='covered';g.queenTeam=0;
    g.discs.forEach(d=>{d.pocketed=true;});
    const white=g.discs.find(d=>d.kind==='white')!,black=g.discs.find(d=>d.kind==='black')!;
    Object.assign(white,{pocketed:false,x:240,y:240});
    Object.assign(black,{pocketed:false,x:800,y:450});
    const shot=await chooseShot(g,'hard',rng(9));
    const result=simulateShot(g,shot);
    expect(result.winner).toBe(0);expect(result.points).toBe(4);
  },10000);
  it('is reproducible and Hard can cancel between bounded trials',async()=>{
    const g=createCarrom(['A','B']);
    expect(await chooseShot(g,'easy',rng(5))).toEqual(await chooseShot(g,'easy',rng(5)));
    let pauses=0;
    await expect(chooseShot(g,'hard',rng(1),async()=>{pauses++;},()=>pauses===2)).rejects.toThrow('cancelled');
    expect(pauses).toBe(2);
    g.winner=0;await expect(chooseShot(g,'medium')).rejects.toThrow('finished');
  });
});

import { describe, expect, it } from 'vitest';
import { boardRules, createLudo, legalTokens, move, roll, square } from './engine';
import { chooseToken, type Difficulty } from './computer';
import { SIX_TRACK, sixPosition } from './board';
const rng=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
describe('Ludo computer opponents and six-arm variant',()=>{
  it('selects random legal tokens on Easy and rejects unavailable actions',()=>{
    const g=createLudo(['A','B']);g.players[0].tokens=[0,2,4,6];
    const rolled=roll(g,1);
    expect(chooseToken(rolled,'easy',()=>0)).toBe(0);
    expect(chooseToken(rolled,'easy',()=>0.99)).toBe(3);
    expect(()=>chooseToken(g,'hard')).toThrow();
    expect(rolled.players[0].tokens).toEqual([0,2,4,6]);
  });
  it('finishes rather than moving an ordinary token at both strategic levels',()=>{
    for(const level of ['medium','hard'] as const) {
      const g=createLudo(['A','B']);g.players[0].tokens=[54,10,-1,-1];
      expect(chooseToken(roll(g,2),level,()=>0)).toBe(0);
    }
  });
  it('Hard captures an opponent on an unprotected square',()=>{
    const g=createLudo(['A','B']);g.players[0].tokens=[27,4,-1,-1];g.players[1].tokens=[3,-1,-1,-1];
    const rolled=roll(g,2);
    expect(chooseToken(rolled,'hard',()=>0)).toBe(0);
    expect(move(rolled,0).players[1].tokens[0]).toBe(-1);
  });
  it('Hard escapes an exposed token onto a star',()=>{
    const g=createLudo(['A','B']);g.players[0].tokens=[20,0,-1,-1];g.players[1].tokens=[43,-1,-1,-1];
    expect(chooseToken(roll(g,1),'hard',()=>0)).toBe(0);
  });
  it('has 78 distinct cells and aligns every six-arm exit with its lane',()=>{
    expect(new Set(SIX_TRACK.map(p=>p.join(','))).size).toBe(78);
    for(let c=0;c<6;c++) for(let p=0;p<82;p++) {
      const a=sixPosition(c,0,p), b=sixPosition(c,0,p+1);
      expect(Math.hypot(a[0]-b[0],a[1]-b[1])).toBeLessThanOrEqual(2.1);
    }
    expect(boardRules(6).safe.size).toBe(12);
    expect(createLudo(['A','B'],0,6).players.map(p=>p.color)).toEqual([0,3]);
    expect(()=>createLudo(['A','B','C','D','E'],0,4)).toThrow();
    expect(()=>createLudo(Array(7).fill('A'))).toThrow();
  });
  it('protects all six starts/stars, captures on ordinary cells, and isolates lanes',()=>{
    for(let color=0;color<6;color++) {
      const other=(color+1)%6;
      for(const offset of [0,8,9]) {
        const g=createLudo(Array.from({length:6},(_,i)=>`${i}`),color);
        const target=square(other,offset,6);
        const distance=(target-color*13+78)%78;
        g.players[color].tokens[0]=distance-1;
        g.players[other].tokens=[offset,77,-1,-1];
        const moved=move(roll(g,1),0);
        expect(moved.players[other].tokens[0]).toBe(offset===9 ? -1 : offset);
        expect(moved.players[other].tokens[1]).toBe(77);
      }
    }
  });
  it('requires exact six-arm finish and recognizes victory',()=>{
    const g=createLudo(Array(6).fill('A'));g.players[0].tokens=[82,82,82,80];
    expect(roll(g,3).current).toBe(1);
    expect(move(roll(g,2),3).winner).toBe(0);
  });
  for(const difficulty of ['easy','medium','hard'] as Difficulty[]) it(`completes 2–6 seat matches on both boards at ${difficulty}`,()=>{
    for(const size of [4,6] as const) for(let count=2;count<=size;count++) {
      const random=rng(count*13+size);
      let g=createLudo(Array.from({length:count},(_,i)=>`${i}`),0,size);
      for(let action=0;action<15000 && g.winner===undefined;action++) {
        g=roll(g,1+Math.floor(random()*6));
        if(legalTokens(g).length) g=move(g,chooseToken(g,difficulty,random));
        expect(g.players.every(p=>p.tokens.length===4 && p.tokens.every(t=>Number.isInteger(t) && t>=-1 && t<=boardRules(size).finish))).toBe(true);
      }
      expect(g.winner).toBeDefined();
      expect(g.players[g.winner!].tokens).toEqual(Array(4).fill(boardRules(size).finish));
    }
  });
});

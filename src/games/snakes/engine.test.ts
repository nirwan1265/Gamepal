import {describe,it,expect} from 'vitest';
import {FINISHES,generateBoard,createGame,takeTurn,cellPosition} from './engine';
describe('Snakes and ladders',()=>{
  it('generates safe varied boards at all four sizes',()=>{
    for(const finish of FINISHES) for(let seed=1;seed<=20;seed++) {
      let value=seed;const random=()=>{value=(value*1664525+1013904223)>>>0;return value/4294967296;};
      const b=generateBoard(finish,random),ends=b.jumps.flatMap(j=>[j.from,j.to]);
      expect(new Set(ends).size).toBe(ends.length);
      expect(ends.every(n=>n>1 && n<finish)).toBe(true);
      expect(b.jumps.some(j=>j.from>j.to)).toBe(true);expect(b.jumps.some(j=>j.from<j.to)).toBe(true);
      expect(b.jumps.length).toBeGreaterThanOrEqual(Math.floor(finish/12)-2);
    }
    expect(generateBoard(100,()=>0.1)).not.toEqual(generateBoard(100,()=>0.8));
  });
  it('climbs and slides only on landing; permits shared squares',()=>{
    let g=createGame(['A','B'],{finish:100,jumps:[{from:4,to:30},{from:32,to:6}]});
    g=takeTurn(g,4);expect(g.positions).toEqual([30,0]);
    g=takeTurn(g,4);expect(g.positions).toEqual([30,30]);
    g=takeTurn(g,2);expect(g.positions).toEqual([6,30]);
    expect(g.current).toBe(1);
  });
  it('handles exact finish, easy finish, winner lock and bad dice',()=>{
    const g={...createGame(['A','B'],{finish:100,jumps:[]}),positions:[98,0]};
    expect(takeTurn(g,6).positions[0]).toBe(98);
    expect(takeTurn(g,2).winner).toBe(0);
    const won=takeTurn({...g,exact:false},6);expect(won.winner).toBe(0);
    expect(()=>takeTurn(won,1)).toThrow();expect(()=>takeTurn(g,0)).toThrow();
  });
  it('maps unique serpentine squares at every size and completes a long game',()=>{
    for(const finish of FINISHES) {
      const points=Array.from({length:finish},(_,i)=>cellPosition(i+1,finish).join(','));
      expect(new Set(points).size).toBe(finish);
      let g=createGame(['A','B','C','D'],generateBoard(finish,()=>0.3));
      let seed=81;
      for(let i=0;i<finish*100 && g.winner===undefined;i++) { seed=(seed*1664525+1013904223)>>>0;g=takeTurn(g,1+Math.floor(seed/4294967296*6)); }
      expect(g.winner).toBeDefined();
    }
  });
});

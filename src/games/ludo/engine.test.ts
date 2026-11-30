import { describe,it,expect } from 'vitest';
import { boardRules, createLudo,roll,move,legalTokens,resolveMove,square } from './engine';
import { TRACK, classicPoint, insideTile, position, sixPosition, yardGrid, yardSlot } from './board';
describe('Ludo',()=>{
  it('supports 2–4 seats, opposite two-player corners, and validates rolls',()=>{
    expect(createLudo(['A','B']).players.map(p=>p.color)).toEqual([0,2]);
    expect(createLudo(['A','B','C','D']).players).toHaveLength(4);
    expect(()=>createLudo(['A'])).toThrow();
    expect(()=>roll(createLudo(['A','B']),7)).toThrow();
  });
  it('requires six to leave and forfeits third six without undo',()=>{
    let g=createLudo(['A','B']);
    expect(roll(g,4).current).toBe(1);
    g=move(roll(g,6),0); expect(g.players[0].tokens[0]).toBe(0);
    g=move(roll(g,6),0); expect(g.players[0].tokens[0]).toBe(6);
    g=roll(g,6); expect(g.current).toBe(1);expect(g.players[0].tokens[0]).toBe(6);
  });
  it('captures stacks on plain squares and grants bonus',()=>{
    const g=createLudo(['A','B']);g.players[0].tokens[0]=27;g.players[1].tokens=[3,3,-1,-1];
    const {next:moved, steps, captured}=resolveMove(roll(g,2),0);
    expect(moved.players[1].tokens).toEqual([-1,-1,-1,-1]);expect(moved.current).toBe(0);
    expect(g.players[1].tokens[0]).toBe(3);
    expect(steps.map(step=>[step.from,step.to])).toEqual([[27,28],[28,29]]);
    expect(captured).toEqual([
      { seat:1, token:0, from:3, to:-1 },
      { seat:1, token:1, from:3, to:-1 },
    ]);
  });
  it('protects stars and private lanes',()=>{
    const g=createLudo(['A','B']);g.players[0].tokens[0]=25;g.players[1].tokens=[0,51,-1,-1];
    const {next:moved, captured}=resolveMove(roll(g,1),0);
    expect(moved.players[1].tokens).toEqual([0,51,-1,-1]);
    expect(captured).toEqual([]);
  });
  it('traces one entry step and every step across the home lane on both boards',()=>{
    for(const size of [4,6] as const) {
      const game=createLudo(['A','B'],0,size);
      expect(resolveMove(roll(game,6),0).steps).toEqual([{ seat:0, token:0, from:-1, to:0 }]);
      const {lane,finish}=boardRules(size);
      game.players[0].tokens[0]=lane-1;
      const ending=resolveMove(roll(game,6),0);
      expect(ending.steps.map(step=>step.to)).toEqual([lane,lane+1,lane+2,lane+3,lane+4,finish]);
    }
  });
  it('requires exact finish and ends immediately on fourth home',()=>{
    const g=createLudo(['A','B']);g.players[0].tokens=[56,56,56,54];
    expect(roll(g,3).current).toBe(1);
    const won=move(roll(g,2),3);expect(won.winner).toBe(0);expect(legalTokens(won)).toEqual([]);expect(()=>roll(won,2)).toThrow();
  });
  it('maps a continuous ring with correct exits for every color',()=>{
    expect(new Set(TRACK.map(p=>p.join(','))).size).toBe(52);
    for(let c=0;c<4;c++) for(let p=0;p<56;p++) {
      const a=position(c,0,p),b=position(c,0,p+1);
      expect(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])).toBeLessThanOrEqual(2);
    }
    expect(square(2,3)).toBe(29);
  });
  it('accepts only the destination tile on both square and rotated tracks', () => {
    expect(insideTile(0.49, 0.49, 0)).toBe(true);
    expect(insideTile(0.51, 0, 0)).toBe(false);
    expect(insideTile(0.6, 0, 60)).toBe(false);
    expect(insideTile(0.5, 0.17, 60)).toBe(true);
    expect(insideTile(-0.35, 0.35, 60)).toBe(true);
    expect(insideTile(0.65, 0.65, 60)).toBe(false);
  });
  it('puts the four numbered yard tokens in the four grid-cell centres on both boards', () => {
    for (const size of [4, 6] as const) {
      for (let color = 0; color < size; color++) {
        const { center: [row, col], side } = yardGrid(size, color);
        const offset = side / 4;
        const expected = [[row - offset, col - offset], [row - offset, col + offset],
          [row + offset, col - offset], [row + offset, col + offset]];
        for (const [token, point] of expected.entries()) {
          expect(yardSlot(size, color, token)).toEqual(point);
          const rendered = size === 4 ? classicPoint(position(color, token, -1)) : sixPosition(color, token, -1);
          expect(rendered[0]).toBeCloseTo(point[0]);
          expect(rendered[1]).toBeCloseTo(point[1]);
        }
      }
    }
  });
  it('can complete a whole three-player match with legal moves',()=>{
    let seed=42;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    let g=createLudo(['A','B','C']);
    for(let i=0;i<10000 && g.winner===undefined;i++) {
      g=roll(g,1+Math.floor(random()*6));const legal=legalTokens(g);
      if(legal.length) g=move(g,legal[Math.floor(random()*legal.length)]);
      expect(g.players.every(p=>p.tokens.every(t=>t>=-1 && t<=56))).toBe(true);
    }
    expect(g.winner).toBeDefined();
  });
});

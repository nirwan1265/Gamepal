import { describe, it, expect } from 'vitest';
import { createFlashDeck } from '../flash/engine';
import { start, bet, advance, finish, outcome, playable } from './engine';
const deck=createFlashDeck();
const card=(rank:string)=>deck.find(c=>c.rank===rank)!;
describe('In Between',()=>{
  it('distinguishes strict inside, posts, outside, and blocked spreads',()=>{
    expect(outcome([card('2'),card('A')],card('K'))).toBe('inside');
    expect(outcome([card('4'),card('9')],card('9'))).toBe('post');
    expect(outcome([card('4'),card('9')],card('A'))).toBe('outside');
    expect(playable([card('4'),card('5')])).toBe(false);
  });
  it('handles double post losses and conserves ledger plus pot',()=>{
    let t=start(['A','B'],5,true,()=>0.4);
    t={...t,posts:[[card('4'),card('9')],t.posts[1]],stock:[card('4')]};
    const result=bet(t,10);
    expect(result.ledger[0]).toBe(-25);
    expect(result.result).toMatchObject({ card: card('4'), change: -20 });
    expect(result.ledger.reduce((a,b)=>a+b,0)+result.pot).toBe(0);
    expect(()=>bet(result,5)).toThrow();
    expect(finish(result).ledger.reduce((a,b)=>a+b,0)).toBeCloseTo(0);
  });
  it('refills an emptied pot and rejects invalid wagers',()=>{
    let t=start(['A','B'],5,false,()=>0.4);
    t={...t,posts:[[card('2'),card('A')],t.posts[1]],stock:[card('8')]};
    expect(()=>bet(t,11)).toThrow();
    expect(()=>bet(t,NaN)).toThrow();
    const result=bet(t,10);
    expect(result.pot).toBe(10);
    expect(result.ledger).toEqual([0,-10]);
    expect(result.result).toMatchObject({ card: card('8'), change: 10 });
  });
  it('deals 17 unique pairs and completes five full rounds',()=>{
    let t=start(Array.from({length:17},(_,i)=>String(i)),5,false,()=>0.42);
    expect(new Set([...t.posts.flat(),...t.stock].map(c=>c.id)).size).toBe(52);
    expect(t.stock).toHaveLength(18);
    for(let i=0;i<85;i++) t=advance(bet(t,0),()=>0.42);
    expect(t.ended).toBe(true);
    expect(t.ledger.every(n=>n===0)).toBe(true);
  });
});

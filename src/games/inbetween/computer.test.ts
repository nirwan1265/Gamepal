import {describe,it,expect} from 'vitest';
import {chooseInBetweenWager,observeInBetween,odds,type Difficulty} from './computer';
import {start,bet,advance,finish} from './engine';
import {createFlashDeck} from '../flash/engine';
const deck=createFlashDeck();const card=(rank:string)=>deck.find(c=>c.rank===rank&&c.suit==='clubs')!;
const rng=()=>{let seed=61;return ()=>((seed=seed*16807%2147483647)-1)/2147483646;};
describe('In Between computer opponents',()=>{
  it('does not expose stock order or other players posts',()=>{
    const t=start(['A','B','C'],5,false,rng());const changed={...t,stock:[...t.stock].reverse(),posts:t.posts.map((p,i)=>i?[...p].reverse():p)};
    expect(observeInBetween(t)).toEqual(observeInBetween(changed));
    for(const level of ['easy','medium','hard'] as Difficulty[])expect(chooseInBetweenWager(observeInBetween(t),level,rng())).toBe(chooseInBetweenWager(observeInBetween(changed),level,rng()));
  });
  it('counts known posts and double-post penalties correctly',()=>{
    const o={posts:[card('2'),card('10')],boot:5,pot:100,doublePost:false};
    expect(odds(o)).toEqual({win:28/50,post:6/50,edge:6/50});
    expect(chooseInBetweenWager(o,'hard')).toBeGreaterThan(0);
    expect(odds({...o,doublePost:true}).edge).toBe(0);
    expect(chooseInBetweenWager({...o,doublePost:true},'hard')).toBe(0);
  });
  it('passes equal/adjacent posts at every level and respects wager limits',()=>{
    for(const level of ['easy','medium','hard'] as Difficulty[]){
      for(const rank of ['2','3'])expect(chooseInBetweenWager({posts:[card('2'),card(rank)],boot:1,pot:20,doublePost:false},level)).toBe(0);
      const amount=chooseInBetweenWager({posts:[card('2'),card('A')],boot:10,pot:10,doublePost:true},level,()=>.9);expect(amount).toBe(10);
    }
  });
  for(const level of ['easy','medium','hard'] as Difficulty[])for(const doublePost of [false,true])it(`${level}, double posts ${doublePost}: completes five-round tables`,()=>{
    for(const count of [2,17]){
      const random=rng();let t=start(Array.from({length:count},(_,i)=>`P${i}`),5,doublePost,random);
      let turns=0;
      while(!t.ended&&turns<100){
        const snapshot=JSON.stringify(t),amount=chooseInBetweenWager(observeInBetween(t),level,random);
        expect(JSON.stringify(t)).toBe(snapshot);expect(Number.isInteger(amount)).toBe(true);
        t=bet(t,amount);expect(t.ledger.reduce((a,b)=>a+b,0)+t.pot).toBeCloseTo(0);t=advance(t,random);turns++;
      }
      expect(t.ended).toBe(true);expect(turns).toBe(count*5);expect(t.ledger.reduce((a,b)=>a+b,0)).toBeCloseTo(0);
    }
  });
  it('settles the pot equally when stopping after a computer wager',()=>{
    let t=start(['A','B','C'],5,true,rng());t=bet(t,chooseInBetweenWager(observeInBetween(t),'hard'));
    const ended=finish(t);expect(ended.pot).toBe(0);expect(ended.ledger.reduce((a,b)=>a+b,0)).toBeCloseTo(0);expect(finish(ended)).toBe(ended);
  });
});

import {describe,it,expect} from 'vitest';
import {chooseJokerIndex,playJokerComputer} from './computer';
import {createJokerGame,drawJokerCard,prepareJokerTurn,type Game} from './table';
import {createJokerDeck} from './engine';
const rng=(seed:number)=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
describe('Joker solo opponents',()=>{
  it('random computers finish seeded games preserving all cards and pairs',()=>{
    for(let seed=1;seed<=60;seed++){
      const random=rng(seed);let g=createJokerGame(['A','B','C','D'],random);
      for(let move=0;move<2000&&g.loserId===undefined;move++){
        expect(g.players[g.current].hand.length).toBeGreaterThan(0);
        const before=JSON.stringify(g);const next=playJokerComputer(g,random);expect(JSON.stringify(g)).toBe(before);g=next;
        const cards=g.players.flatMap(p=>p.hand);
        expect(cards.length+g.players.reduce((n,p)=>n+p.pairs*2,0)).toBe(53);
        const discards = g.discardPile.flatMap(({ cards: pair }) => pair);
        expect(new Set([...cards, ...discards].map(card => card.id)).size).toBe(53);
        expect(g.discardPile.every(({ cards: [first, second] }) => first.rank === second.rank)).toBe(true);
        expect(g.players.every(player => player.pairs === g.discardPile.filter(pair => pair.seat === player.id).length)).toBe(true);
        expect(cards.filter(c=>c.rank==='JOKER')).toHaveLength(1);
      }
      expect(g.loserId).toBeDefined();expect(g.players[g.loserId!].hand.map(c=>c.rank)).toEqual(['JOKER']);
      expect(g.players.reduce((n,p)=>n+p.pairs,0)).toBe(26);
      expect(()=>playJokerComputer(g,random)).toThrow('finished');
    }
  });
  it('makes only in-range choices using a count, with deterministic injected randomness',()=>{
    for(let count=1;count<=14;count++){
      expect(chooseJokerIndex(count,()=>0)).toBe(0);
      expect(chooseJokerIndex(count,()=>.999)).toBe(count-1);
    }
    expect(()=>chooseJokerIndex(0)).toThrow();
  });
  it('rejects unprepared and invalid draws without mutation',()=>{
    const g=createJokerGame(['A','B','C','D'],rng(4));expect(()=>drawJokerCard(g,0)).toThrow('Begin');
    const ready=prepareJokerTurn(g,rng(2));expect(()=>drawJokerCard(ready,-1)).toThrow('available');expect(()=>drawJokerCard(ready,100)).toThrow('available');
    expect(prepareJokerTurn(ready)).toBe(ready);
  });
  it('skips safe players and supports spectating after the human is safe',()=>{
    const deck=createJokerDeck(),joker=deck.find(c=>c.rank==='JOKER')!,aces=deck.filter(c=>c.rank==='A');
    const g:Game={players:[{id:0,name:'You',hand:[],pairs:10},{id:1,name:'Bot1',hand:[aces[0]],pairs:5},{id:2,name:'Bot2',hand:[],pairs:5},{id:3,name:'Bot3',hand:[aces[1],joker],pairs:5}],discardPile:[],current:1,privateReady:true};
    const next=drawJokerCard(g,0);expect(next.loserId).toBe(3);expect(next.players[0].hand).toHaveLength(0);expect(next.players[1].hand).toHaveLength(0);
    expect(next.lastDraw).toEqual({index:0,card:aces[1],pair:[aces[1],aces[0]]});
    expect(next.discardPile).toEqual([{ seat: 1, cards: [aces[1], aces[0]] }]);
    const unmatched = drawJokerCard(g, 1);
    expect(unmatched.lastDraw).toEqual({ index: 1, card: joker, pair: undefined });
    expect(unmatched.players[1].hand).toContain(joker);
    expect(unmatched.discardPile).toBe(g.discardPile);
  });
  it('skips a starting seat whose pairs all disappear on the deal',()=>{
    let found=false;
    for(let seed=1;seed<5000&&!found;seed++){
      const g=createJokerGame(['A','B','C','D'],rng(seed));if(!g.players[0].hand.length){found=true;expect(g.current).not.toBe(0);expect(g.players[g.current].hand.length).toBeGreaterThan(0);}
    }
    expect(found).toBe(true);
  });
});

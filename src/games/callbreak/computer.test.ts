import {describe,it,expect} from 'vitest';
import {createCallBreakRound,playCallBreak} from './table';
import {chooseCallBreakAction,observeCallBreak,type Difficulty,type Observation} from './computer';
import {legalCallBreakCards,scoreCallBreakDeal} from './engine';
import {createFlashDeck} from '../flash/engine';
const deck=createFlashDeck();const card=(rank:string,suit='clubs')=>deck.find(c=>c.rank===rank&&c.suit===suit)!;
const rng=()=>{let seed=91;return ()=>((seed=seed*16807%2147483647)-1)/2147483646;};
describe('Call Break computers and table',()=>{
  it('excludes all opposing hands from observations and decisions',()=>{
    const g=createCallBreakRound(['A','B','C','D'],3,rng());
    const changed={...g,players:g.players.map((p,i)=>i?{...p,hand:[...g.players[i===3?1:i+1].hand]}:p)};
    expect(observeCallBreak(g)).toEqual(observeCallBreak(changed));
    for(const level of ['easy','medium','hard'] as Difficulty[])expect(chooseCallBreakAction(observeCallBreak(g),level,rng())).toEqual(chooseCallBreakAction(observeCallBreak(changed),level,rng()));
  });
  for(const level of ['easy','medium','hard'] as Difficulty[])it(`${level} completes all five deals with 13 tricks and correct totals`,()=>{
    let totals=[0,0,0,0];const random=rng();
    for(let deal=0;deal<5;deal++){
      let g=createCallBreakRound(['A','B','C','D'],deal%4,random);
      for(let turn=0;turn<56;turn++){
        const before=JSON.stringify(g),action=chooseCallBreakAction(observeCallBreak(g),level,random);
        expect(JSON.stringify(g)).toBe(before);
        if(action.type==='play')expect(legalCallBreakCards(g.players[g.current].hand,g.trick).map(c=>c.id)).toContain(action.id);
        else expect(action.value).toBeGreaterThanOrEqual(1);
        g=playCallBreak(g,action,totals);
        const all=[...g.players.flatMap(p=>p.hand),...g.trick.map(p=>p.card),...g.history.flat().map(p=>p.card)];
        expect(all).toHaveLength(52);expect(new Set(all.map(c=>c.id)).size).toBe(52);
      }
      expect(g.result).toBeDefined();expect(g.history).toHaveLength(13);expect(g.players.reduce((n,p)=>n+p.tricks,0)).toBe(13);
      const expected=g.players.map((p,i)=>Number((totals[i]+scoreCallBreakDeal(p.bid!,p.tricks)).toFixed(1)));
      expect(g.result!.totals).toEqual(expected);totals=g.result!.totals;
      expect(()=>playCallBreak(g,{type:'bid',value:2},totals)).toThrow('finished');
    }
  });
  it('rejects illegal calls, premature plays and off-suit plays',()=>{
    let g=createCallBreakRound(['A','B','C','D'],3,rng());
    expect(()=>playCallBreak(g,{type:'bid',value:9})).toThrow();
    expect(()=>playCallBreak(g,{type:'play',id:g.players[0].hand[0].id})).toThrow('bidding');
    for(let i=0;i<4;i++)g=playCallBreak(g,{type:'bid',value:2});
    g.trick=[{playerId:3,card:card('A','hearts')}];g.players[0].hand=[card('2','hearts'),card('A')];
    expect(()=>playCallBreak(g,{type:'play',id:card('A').id})).toThrow('legal');
  });
  it('Hard avoids leading an ace into a publicly known trumping void',()=>{
    const o:Observation={id:0,phase:'playing',hand:[card('A'),card('2'),card('K','hearts')],trick:[],history:[[{playerId:0,card:card('3')},{playerId:1,card:card('3','spades')},{playerId:2,card:card('4')},{playerId:3,card:card('5')}]],calls:[2,2,2,2],won:[0,1,0,0]};
    expect(chooseCallBreakAction(o,'medium')).toEqual({type:'play',id:card('A').id});
    expect(chooseCallBreakAction(o,'hard')).toEqual({type:'play',id:card('2').id});
  });
  it('preserves trump when no legal play can win',()=>{
    const o:Observation={id:3,phase:'playing',hand:[card('2','spades'),card('2')],trick:[{playerId:0,card:card('A','hearts')},{playerId:1,card:card('K','spades')},{playerId:2,card:card('3','hearts')}],history:[],calls:[2,2,2,2],won:[0,0,0,0]};
    expect(chooseCallBreakAction(o,'hard')).toEqual({type:'play',id:card('2').id});
  });
});

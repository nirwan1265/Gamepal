import {describe,it,expect} from 'vitest';
import {chooseKittiGroups,partitions,type Difficulty} from './computer';
import {dealKitti,resolveKitti,splitCarriedPot,validateKittiGroups} from './engine';
import type {FlashSequenceRule} from '../flash/engine';
function seeded(seed=83){return ()=>((seed=seed*16807%2147483647)-1)/2147483646;}
describe('Kitti computer opponents',()=>{
  it('enumerates exactly 280 distinct complete partitions',()=>{
    const hand=dealKitti(2,seeded())[0],splits=partitions(hand,'akq-high');
    expect(splits).toHaveLength(280);
    const keys=splits.map(groups=>groups.map(g=>g.map(c=>c.id).sort().join(',')).sort().join('|'));
    expect(new Set(keys).size).toBe(280);
  });
  for(const level of ['easy','medium','hard'] as Difficulty[])for(const rule of ['akq-high','a23-high'] as FlashSequenceRule[])it(`${level} preserves nine unique cards and legal order (${rule})`,()=>{
    for(const count of [2,5]){
      const hand=dealKitti(count,seeded(count))[0],before=JSON.stringify(hand);
      const groups=chooseKittiGroups(hand,level,rule,count-1,seeded());
      expect(validateKittiGroups(groups,rule)).toEqual({valid:true});
      expect(groups.flat().map(c=>c.id).sort()).toEqual(hand.map(c=>c.id).sort());
      expect(JSON.stringify(hand)).toBe(before);
      expect(chooseKittiGroups(hand,level,rule,count-1,seeded())).toEqual(groups);
    }
  });
  it('does not depend on actual opposing hands',()=>{
    const hands=dealKitti(5,seeded());const before=chooseKittiGroups(hands[0],'hard','akq-high',4,seeded());
    hands[1]=[...hands[2]].reverse();hands[3]=[...hands[4]].reverse();
    expect(chooseKittiGroups(hands[0],'hard','akq-high',4,seeded())).toEqual(before);
  });
  it('plays repeated mixed-difficulty deals through resolution and equal pot closure',()=>{
    const rng=seeded();let pot=0,ledgers=[0,0,0,0,0];
    for(let deal=0;deal<5;deal++){
      pot+=50;ledgers=ledgers.map(n=>n-10);
      const players=dealKitti(5,rng).map((hand,id)=>({id,groups:chooseKittiGroups(hand,(['easy','medium','hard'] as Difficulty[])[id%3],'akq-high',4,rng)}));
      const result=resolveKitti(players,'akq-high');
      if(result.winnerId!==undefined){ledgers[result.winnerId]+=pot;pot=0;}
      expect(ledgers.reduce((a,b)=>a+b,0)+pot).toBe(0);
    }
    expect(splitCarriedPot(ledgers,pot).reduce((a,b)=>a+b,0)).toBeCloseTo(0);
  });
  it('rejects incomplete or duplicated hands and invalid opponent counts',()=>{
    const hand=dealKitti(2)[0];
    expect(()=>chooseKittiGroups(hand.slice(1),'easy','akq-high',1)).toThrow();
    expect(()=>chooseKittiGroups(Array(9).fill(hand[0]),'hard','akq-high',1)).toThrow();
    expect(()=>chooseKittiGroups(hand,'medium','akq-high',0)).toThrow();
  });
});

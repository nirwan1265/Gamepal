import {describe,it,expect} from 'vitest';
import {chooseAction,observe,type Difficulty} from './computer';
import {deal,draw,discard,declare,type Table,type Mode} from './engine';
import {createMarriageDeck} from '../marriage/deck';
const cards=createMarriageDeck().filter(c=>c.deck===1);
const card=(rank:string,suit='clubs')=>cards.find(c=>c.rank===rank&&c.suit===suit)!;
function step(g:Table,level:Difficulty){const a=chooseAction(observe(g),level,()=>0.3);return a.type==='declare'?declare(g):a.type==='draw'?draw(g,a.source,()=>0.3):discard(g,a.ids);}
describe('draw/pair computer opponents',()=>{
  it('does not expose opponent cards or stock order to decisions',()=>{
    const g=deal('jutpatti',3,2,()=>0.4),changed={...g,stock:[...g.stock].reverse(),hands:g.hands.map((h,i)=>i===g.current?h:[...h].reverse())};
    const hidden=changed.hands[1][0];
    changed.hands[1][0]=changed.stock[0];changed.stock[0]=hidden;
    expect(observe(g)).toEqual(observe(changed));
    expect(Object.keys(observe(g))).not.toContain('stock');
    for(const level of ['easy','medium','hard'] as Difficulty[])expect(chooseAction(observe(g),level,()=>0.2)).toEqual(chooseAction(observe(changed),level,()=>0.2));
  });
  it('recognizes wild pairs and declares Jut on every level',()=>{
    const g={...deal('jutpatti',2),drawn:true,wild:'7'};
    g.hands[0]=[card('A'),card('A','hearts'),card('2'),card('2','hearts'),card('K'),card('7')];
    for(const level of ['easy','medium','hard'] as Difficulty[])expect(step(g,level).winner).toBe(0);
  });
  it('medium discards high same-rank sets in Dhumbal',()=>{
    const g={...deal('dhumbal',2),drawn:true};g.hands[0]=[card('K'),card('K','hearts'),card('2')];
    expect(step(g,'medium').hands[0]).toEqual([card('2')]);
  });
  it('hard is more cautious with calls against short hands',()=>{
    const g=deal('dhumbal',2);g.hands[0]=[card('4')];g.hands[1]=[card('A')];
    expect(chooseAction(observe(g),'medium').type).toBe('declare');
    expect(chooseAction(observe(g),'hard').type).toBe('draw');
  });
  it('uses the only available draw source',()=>{
    const g=deal('jutpatti',2);g.stock=[];
    for(const level of ['easy','medium','hard'] as Difficulty[])expect(chooseAction(observe(g),level)).toEqual({type:'draw',source:'pile'});
    g.stock=[g.pile[0]];g.pile=[];
    expect(chooseAction(observe(g),'hard')).toEqual({type:'draw',source:'stock'});
  });
  for(const mode of ['dhumbal','jutpatti'] as Mode[])for(const level of ['easy','medium','hard'] as Difficulty[])it(`${mode} ${level} plays legal multi-player turns`,()=>{
    let seed=17;const rng=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
    let g=deal(mode,6,5,rng);
    for(let i=0;i<420&&g.winner===undefined;i++){
      const before=g;g=step(g,level);
      expect(g).not.toBe(before);
      const all=[...g.hands.flat(),...g.stock,...g.pile,...(g.indicator?[g.indicator]:[])];
      expect(new Set(all.map(c=>c.id)).size).toBe(52);
      if(mode==='jutpatti')expect(g.hands.every(h=>h.length===5||h.length===6)).toBe(true);
    }
    if(mode==='dhumbal')expect(g.winner).toBeDefined();
  });
});

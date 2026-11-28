import {createMarriageDeck, type MarriageCard as Card} from '../marriage/deck';
import {paired,total,type Mode,type Table} from './engine';
export type Difficulty='easy'|'medium'|'hard';
// Deliberately excludes opponents' cards and the stock order.
export type Observation={mode:Mode; hand:Card[]; pile:Card[]; indicator?:Card; wild?:string; drawn:boolean; stockCount:number; opponentCounts:number[]};
export type Action={type:'declare'}|{type:'draw';source:'stock'|'pile'}|{type:'discard';ids:string[]};
export function observe(g:Table):Observation{return {mode:g.mode,hand:[...g.hands[g.current]],pile:[...g.pile],indicator:g.indicator,wild:g.wild,drawn:g.drawn,stockCount:g.stock.length,opponentCounts:g.hands.filter((_,i)=>i!==g.current).map(h=>h.length)};}
function options(o:Observation,hand=o.hand):Card[][] {
  return o.mode==='jutpatti'?hand.map(c=>[c]):[...new Set(hand.map(c=>c.rank))].map(rank=>hand.filter(c=>c.rank===rank));
}
function remaining(hand:Card[],removed:Card[]){return hand.filter(c=>!removed.some(r=>r.id===c.id));}
function quality(o:Observation,hand:Card[]):number {
  if(o.mode==='dhumbal')return -total(hand);
  const counts=new Map<string,number>();let wild=0;
  for(const c of hand)if(c.rank===o.wild)wild++;else counts.set(c.rank,(counts.get(c.rank)??0)+1);
  return [...counts.values()].reduce((s,n)=>s+Math.floor(n/2),0)*10+wild*11;
}
function unseen(o:Observation){const known=new Set([...o.hand,...o.pile,...(o.indicator?[o.indicator]:[])].map(c=>c.id));return createMarriageDeck().filter(c=>c.deck===1&&!known.has(c.id));}
function bestQuality(o:Observation,hand:Card[]){if(o.mode==='jutpatti'&&paired(hand,o.wild))return 100;return Math.max(...options(o,hand).map(remove=>quality(o,remaining(hand,remove))));}
export function chooseAction(o:Observation,level:Difficulty,random=Math.random):Action {
  const points=total(o.hand);
  if(o.mode==='jutpatti'&&o.drawn&&paired(o.hand,o.wild))return {type:'declare'};
  if(o.mode==='dhumbal'&&!o.drawn&&points<=5&&(level!=='hard'||points<=2||o.opponentCounts.every(n=>n>=3)))return {type:'declare'};
  if(!o.drawn){
    const stockAvailable=o.stockCount>0||o.pile.length>1,top=o.pile.at(-1);
    if(!stockAvailable)return {type:'draw',source:'pile'};
    if(!top)return {type:'draw',source:'stock'};
    if(level==='easy')return {type:'draw',source:random()<0.25?'pile':'stock'};
    const known=bestQuality(o,[...o.hand,top]);
    const pool=unseen(o);
    const threshold=level==='hard'&&pool.length?pool.reduce((sum,c)=>sum+bestQuality(o,[...o.hand,c]),0)/pool.length:quality(o,o.hand);
    return {type:'draw',source:known>threshold?'pile':'stock'};
  }
  const choices=options(o);
  if(level==='easy')return {type:'discard',ids:choices[Math.floor(random()*choices.length)].map(c=>c.id)};
  const pool=level==='hard'?unseen(o):[];
  const score=(remove:Card[])=>{const hand=remaining(o.hand,remove);let value=quality(o,hand);
    // One-turn expectation over unknown cards, never the actual stock or other hands.
    if(pool.length)value+=pool.reduce((sum,c)=>sum+bestQuality(o,[...hand,c]),0)/pool.length*0.2;
    return value;
  };
  const best=choices.reduce((a,b)=>score(b)>score(a)?b:a);
  return {type:'discard',ids:best.map(c=>c.id)};
}

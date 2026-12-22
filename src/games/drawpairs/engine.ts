import type { Source } from '../deckPrep';
import { createMarriageDeck, shuffleCards, marriageRanks, type MarriageCard as Card } from '../marriage/deck';
import {discardInstruction} from './instructions';
export type Mode = 'dhumbal' | 'jutpatti';
export type JutPair = [Card, Card];
export type Table = { mode: Mode; hands: Card[][]; stock: Card[]; pile: Card[]; indicator?: Card; wild?: string; current: number; dealer: number; drawn: boolean; throws: number; winner?: number; caught?: number; changes?: number[]; winningPairs?: JutPair[] };
export const total = (hand: Card[]) => hand.reduce((sum,c)=>sum+Math.min(10,marriageRanks.indexOf(c.rank)+1),0);
export function jutPairs(hand: Card[], wild?: string): JutPair[] | undefined {
  if (hand.length !== 6) return undefined;
  const unmatched = new Map<string, Card>();
  const wilds: Card[] = [];
  const pairs: JutPair[] = [];
  for (const card of hand) {
    if (card.rank === wild) {
      wilds.push(card);
      continue;
    }
    const partner = unmatched.get(card.rank);
    if (partner) {
      pairs.push([partner, card]);
      unmatched.delete(card.rank);
    } else {
      unmatched.set(card.rank, card);
    }
  }
  if (unmatched.size > wilds.length) return undefined;
  // After the unmatched cards get one wild each, an even number of wilds remains.
  let index = 0;
  for (const card of unmatched.values()) pairs.push([card, wilds[index++]]);
  for (; index < wilds.length; index += 2) pairs.push([wilds[index], wilds[index + 1]]);
  return pairs;
}
export function paired(hand: Card[], wild?: string) {
  return jutPairs(hand, wild) !== undefined;
}
export const pairDeck = () => createMarriageDeck().filter(c => c.deck === 1);
export function deal(mode:Mode,count:number,dealer=count-1,random: Source<Card>= Math.random):Table {
  if(!Number.isInteger(count)||count<2||count>6||dealer<0||dealer>=count)throw Error('Choose 2–6 players.');
  const deck=typeof random === 'function' ? shuffleCards(pairDeck(),random) : [...random].reverse();
  const hands=Array.from({length:count},()=>[] as Card[]);
  for(let i=0;i<5;i++)for(let j=1;j<=count;j++)hands[(dealer+j)%count].push(deck.pop()!);
  const indicator=mode==='jutpatti'?deck.pop():undefined;
  return {mode,hands,indicator,wild:indicator?marriageRanks[(marriageRanks.indexOf(indicator.rank)+12)%13]:undefined,stock:deck,pile:[deck.pop()!],current:(dealer+1)%count,dealer,drawn:false,throws:0};
}
export function draw(g:Table,source:'stock'|'pile',random=Math.random):Table {
  if(g.winner!==undefined||g.drawn)throw Error('Draw once per turn.');
  let stock=[...g.stock],pile=[...g.pile];
  if(source==='stock'&&!stock.length){stock=shuffleCards(pile.slice(0,-1),random);pile=pile.slice(-1);}
  const c=(source==='stock'?stock:pile).pop();if(!c)throw Error('No card available there. Use the other pile.');
  return {...g,stock,pile,drawn:true,hands:g.hands.map((h,i)=>i===g.current?[...h,c]:h)};
}
export function discard(g:Table,ids:string[]):Table {
  if(g.winner!==undefined||!g.drawn)throw Error('Draw before discarding.');
  const chosen=g.hands[g.current].filter(c=>ids.includes(c.id));
  if(!ids.length||new Set(ids).size!==ids.length||chosen.length!==ids.length||
    (g.mode==='jutpatti'?chosen.length!==1:chosen.some(c=>c.rank!==chosen[0].rank)))throw Error(discardInstruction(g.mode));
  const next={...g,hands:g.hands.map((h,i)=>i===g.current?h.filter(c=>!ids.includes(c.id)):h),pile:[...g.pile,...chosen],current:(g.current+1)%g.hands.length,drawn:false,throws:g.throws+1};
  return g.mode==='dhumbal'&&next.throws>=200?settle(next):next;
}
function settle(g:Table,caller?:number):Table {
  const totals=g.hands.map(total),caught=caller!==undefined&&totals.some((n,i)=>i!==caller&&n<=totals[caller])?caller:undefined;
  const order=Array.from({length:g.hands.length},(_,i)=>(g.dealer+1+i)%g.hands.length).filter(i=>i!==caught);
  const winner=caller!==undefined&&caught===undefined?caller:order.reduce((a,b)=>totals[b]<totals[a]?b:a);
  const changes=totals.map((n,i)=>i===winner?0:-(i===caught?25:n));changes[winner]=-changes.reduce((a,b)=>a+b,0);
  return {...g,winner,caught,changes};
}
export function declare(g:Table):Table {
  if(g.winner!==undefined)throw Error('Round finished.');
  if(g.mode==='dhumbal'){if(g.drawn||total(g.hands[g.current])>5)throw Error('Call before drawing with 5 points or fewer.');return settle(g,g.current);}
  const winningPairs = g.drawn ? jutPairs(g.hands[g.current], g.wild) : undefined;
  if (!winningPairs) throw Error('Draw first and complete three pairs.');
  return {...g,winningPairs,winner:g.current,changes:g.hands.map((_,i)=>i===g.current?1:0)};
}

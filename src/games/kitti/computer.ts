import {rankFlashHand,createFlashDeck,shuffleFlashCards,type FlashCard,type FlashSequenceRule} from '../flash/engine';
import type {KittiGroups} from './engine';
export type Difficulty='easy'|'medium'|'hard';
function strength(cards:FlashCard[],rule:FlashSequenceRule){const r=rankFlashHand(cards,rule);return r.categoryRank*3375+(r.tieBreak[0]??0)*225+(r.tieBreak[1]??0)*15+(r.tieBreak[2]??0);}
function ordered(groups:FlashCard[][],rule:FlashSequenceRule):KittiGroups{return [...groups].sort((a,b)=>strength(b,rule)-strength(a,rule)) as KittiGroups;}
function triples(cards:FlashCard[]){const out:FlashCard[][]=[];for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++)for(let k=j+1;k<cards.length;k++)out.push([cards[i],cards[j],cards[k]]);return out;}
function without(cards:FlashCard[],group:FlashCard[]){const ids=new Set(group.map(c=>c.id));return cards.filter(c=>!ids.has(c.id));}
export function greedySplit(cards:FlashCard[],rule:FlashSequenceRule):KittiGroups{
  let remaining=[...cards];const groups:FlashCard[][]=[];
  while(remaining.length){const best=triples(remaining).reduce((a,b)=>strength(b,rule)>strength(a,rule)?b:a);groups.push(best);remaining=without(remaining,best);}
  return ordered(groups,rule);
}
export function partitions(cards:FlashCard[],rule:FlashSequenceRule):KittiGroups[]{
  const result:KittiGroups[]=[];
  // Anchor each next group on the first remaining card: exactly 280 unique partitions.
  for(const first of triples(cards).filter(g=>g.includes(cards[0]))){const rest=without(cards,first);
    for(const second of triples(rest).filter(g=>g.includes(rest[0])))result.push(ordered([first,second,without(rest,second)],rule));
  }
  return result;
}
// Only the bot's own nine cards and public opponent count enter this API.
export function chooseKittiGroups(hand:FlashCard[],level:Difficulty,rule:FlashSequenceRule,opponents:number,random=Math.random):KittiGroups{
  if(hand.length!==9||new Set(hand.map(c=>c.id)).size!==9)throw Error('Computer needs nine distinct cards.');
  if(!Number.isInteger(opponents)||opponents<1||opponents>4)throw Error('Choose 1–4 opponents.');
  if(level==='easy'){const shuffled=shuffleFlashCards(hand,random);return ordered([shuffled.slice(0,3),shuffled.slice(3,6),shuffled.slice(6)],rule);}
  if(level==='medium')return greedySplit(hand,rule);
  const known=new Set(hand.map(c=>c.id)),unknown=createFlashDeck().filter(c=>!known.has(c.id));
  const benchmarks:number[][]=[];
  for(let sample=0;sample<48;sample++){
    const deck=shuffleFlashCards(unknown,random);const maxima=[0,0,0];
    for(let seat=0;seat<opponents;seat++)greedySplit(deck.slice(seat*9,seat*9+9),rule).forEach((group,i)=>{maxima[i]=Math.max(maxima[i],strength(group,rule));});
    benchmarks.push(maxima);
  }
  let best=greedySplit(hand,rule),bestWins=-1,bestMiddle=-1;
  for(const groups of partitions(hand,rule)){
    const ranks=groups.map(g=>strength(g,rule));let wins=0;
    for(const b of benchmarks)if(ranks[1]>b[1]&&(ranks[0]>b[0]||ranks[2]>b[2]))wins++;
    if(wins>bestWins||(wins===bestWins&&ranks[1]>bestMiddle)){best=groups;bestWins=wins;bestMiddle=ranks[1];}
  }
  return best;
}

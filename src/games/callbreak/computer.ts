import {createFlashDeck,type FlashCard} from '../flash/engine';
import {legalCallBreakCards,callBreakTrickWinner,type PlayedCallBreakCard} from './engine';
import type {Round,Action} from './table';
export type Difficulty='easy'|'medium'|'hard';
export type Observation={hand:FlashCard[];id:number;phase:Round['phase'];trick:PlayedCallBreakCard[];history:PlayedCallBreakCard[][];calls:Array<number|undefined>;won:number[]};
export function observeCallBreak(g:Round):Observation{return {hand:[...g.players[g.current].hand],id:g.current,phase:g.phase,trick:g.trick.map(v=>({...v})),history:g.history.map(t=>t.map(v=>({...v}))),calls:g.players.map(p=>p.bid),won:g.players.map(p=>p.tricks)};}
const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const value=(c:FlashCard)=>ranks.indexOf(c.rank)+2;
const cost=(c:FlashCard)=>value(c)+(c.suit==='spades'?15:0);
function call(hand:FlashCard[],level:Difficulty,random:()=>number){
  if(level==='easy')return Math.min(8,Math.max(1,Math.round(hand.filter(c=>value(c)>=12).length/2+1+(random()-.5)*2)));
  let estimate=0;
  for(const suit of ['clubs','diamonds','hearts','spades']){
    const cards=hand.filter(c=>c.suit===suit),has=(rank:string)=>cards.some(c=>c.rank===rank);
    estimate+=has('A')?1:0;estimate+=has('K')?(cards.length>=2?.7:.25):0;estimate+=has('Q')&&cards.length>=3?.35:0;
    if(level==='hard'){
      if(suit==='spades')estimate+=Math.max(0,cards.length-2)*.55;
      else if(cards.length===0&&hand.filter(c=>c.suit==='spades').length>=3)estimate+=.5;
    }
  }
  return Math.min(8,Math.max(1,Math.floor(estimate+.25)));
}
export function chooseCallBreakAction(o:Observation,level:Difficulty,random=Math.random):Action{
  if(o.phase==='bidding')return {type:'bid',value:call(o.hand,level,random)};
  const legal=legalCallBreakCards(o.hand,o.trick);
  if(!legal.length)throw Error('No legal card available.');
  if(level==='easy')return {type:'play',id:legal[Math.floor(random()*legal.length)].id};
  const cheap=[...legal].sort((a,b)=>cost(a)-cost(b));
  const winners=cheap.filter(c=>callBreakTrickWinner([...o.trick,{playerId:o.id,card:c}])===o.id);
  if(level==='medium')return {type:'play',id:(o.trick.length?(winners[0]??cheap[0]):[...legal].sort((a,b)=>value(b)-value(a))[0]).id};
  const known=new Set([...o.hand,...o.history.flat().map(v=>v.card),...o.trick.map(v=>v.card)].map(c=>c.id));
  const unknown=createFlashDeck().filter(c=>!known.has(c.id));
  const voids=Array.from({length:4},()=>new Set<string>());
  for(const trick of [...o.history,o.trick])if(trick.length)for(const play of trick)if(play.card.suit!==trick[0].card.suit)voids[play.playerId].add(trick[0].card.suit);
  const future=Array.from({length:3-o.trick.length},(_,i)=>(o.id+i+1)%4);
  const secure=(c:FlashCard)=>!unknown.some(u=>u.suit===c.suit&&value(u)>value(c))&&(c.suit==='spades'||!unknown.some(u=>u.suit==='spades')||future.every(id=>!voids[id].has(c.suit)));
  let chosen:FlashCard;
  if(!o.trick.length){
    const masters=cheap.filter(secure);
    // Cash established winners; otherwise lead a low card in a short non-trump suit.
    chosen=masters[0]??[...cheap].sort((a,b)=>{
      const score=(c:FlashCard)=>o.hand.filter(v=>v.suit===c.suit).length*3+cost(c);
      return score(a)-score(b);
    })[0];
  }else{
    const safe=winners.filter(secure);
    chosen=safe[0]??(winners.length?(o.won[o.id]<(o.calls[o.id]??1)&&o.trick.length<3?winners[winners.length-1]:winners[0]):cheap[0]);
  }
  return {type:'play',id:chosen.id};
}

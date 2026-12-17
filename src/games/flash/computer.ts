import {compareFlashHands,createFlashDeck,legalBetRange,rankFlashHand,type FlashCard,type FlashSequenceRule} from './engine';
import type {FlashAction,FlashRound,PlayerStatus} from './table';
import { sideShowOpponent } from './table';
export type Difficulty='easy'|'medium'|'hard';
export type Observation={hand?:FlashCard[];seen:boolean;opponents:PlayerStatus[];pot:number;stake:number;turns:number;seats:number;rule:FlashSequenceRule;canAskSideShow?:boolean;answeringSideShow?:boolean};
export function observeFlash(g:FlashRound,rule:FlashSequenceRule):Observation{
  const p=g.players[g.currentPlayer];return {hand:p.status==='seen'?[...p.hand]:undefined,seen:p.status==='seen',opponents:g.players.filter(v=>v.id!==p.id&&(v.status==='blind'||v.status==='seen')).map(v=>v.status),pot:g.pot,stake:g.currentStake,turns:g.turns,seats:g.players.length,rule,
    canAskSideShow: !!sideShowOpponent(g), answeringSideShow: g.sideShow?.target === p.id};
}
// Estimate against unknown random hands, without accessing the actual deal.
export function estimateEquity(o:Observation,random=Math.random,samples=180):number{
  if(!o.hand)return 1/(o.opponents.length+1);
  const known=new Set(o.hand.map(c=>c.id));const deck=createFlashDeck().filter(c=>!known.has(c.id));let wins=0;
  for(let n=0;n<samples;n++){
    const pool=[...deck];let won=true;
    for(let j=0;j<o.opponents.length;j++){
      const hand=Array.from({length:3},()=>pool.splice(Math.floor(random()*pool.length),1)[0]);
      if(compareFlashHands(o.hand,hand,o.rule)<=0){won=false;break;}
    }
    if(won)wins++;
  }
  return wins/samples;
}
export function chooseFlashAction(o:Observation,level:Difficulty,random=Math.random):FlashAction{
  if (o.answeringSideShow) {
    const rank = o.hand && rankFlashHand(o.hand, o.rule);
    return { type: 'answer-side-show', accept: !!rank && (level === 'easy' ? random() < 0.65
      : rank.categoryRank > 2 || (rank.categoryRank === 2 && random() < 0.65)) };
  }
  const canShow=o.opponents.length===1&&(!o.seen||o.opponents[0]==='seen');
  // Patience is strategy, not a new table rule: bots eventually show or pack.
  if(o.turns>=o.seats*8)return canShow?{type:'show'}:{type:'fold'};
  if(!o.seen){
    if(canShow&&o.turns>=o.seats*2)return {type:'show'};
    if(o.turns>=o.seats*2||random()<(level==='easy'?0.35:0.7))return {type:'see'};
    return {type:'bet',amount:Math.ceil(o.stake)};
  }
  const rank=rankFlashHand(o.hand!,o.rule);
  const strength=level==='hard'?estimateEquity(o,random):rank.categoryRank>=3?0.9:rank.categoryRank===2?0.65:rank.tieBreak[0]/22;
  const range=legalBetRange(o.stake,true,Infinity)!;
  if(canShow){
    const threshold=level==='hard'?range.min/(o.pot+range.min):0.35;
    return strength>threshold||random()<0.12?{type:'show'}:{type:'fold'};
  }
  if (o.canAskSideShow && rank.categoryRank >= 2 && random() < 0.16) return { type: 'side-show' };
  if(level==='easy')return random()<0.25?{type:'fold'}:{type:'bet',amount:Math.ceil(range.min)};
  if((level==='hard'?strength<range.min/(o.pot+range.min):rank.categoryRank===1&&rank.tieBreak[0]<12)&&random()>0.12)return {type:'fold'};
  return {type:'bet',amount:Math.floor(strength>0.8&&random()<0.3?range.max:Math.ceil(range.min))};
}

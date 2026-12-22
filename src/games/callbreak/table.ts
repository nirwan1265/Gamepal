import type { Source } from '../deckPrep';
import {callBreakTrickWinner,dealCallBreak,legalCallBreakCards,scoreCallBreakDeal,type PlayedCallBreakCard} from './engine';
import type {FlashCard} from '../flash/engine';
export type Player={id:number;name:string;hand:FlashCard[];bid?:number;tricks:number};
export type Round={players:Player[];dealer:number;current:number;phase:'bidding'|'playing';trick:PlayedCallBreakCard[];history:PlayedCallBreakCard[][];trickNumber:number;privateReady:boolean;result?:{points:number[];totals:number[]}};
export type Action={type:'bid';value:number}|{type:'play';id:string};
export function createCallBreakRound(names:string[],dealer:number,random: Source<FlashCard>=Math.random):Round{
  if(names.length!==4||!Number.isInteger(dealer)||dealer<0||dealer>3)throw Error('Call Break needs four seats and a valid dealer.');
  return {players:dealCallBreak(random, (dealer + 1) % 4).map((hand,id)=>({id,name:names[id],hand,tricks:0})),dealer,current:(dealer+1)%4,phase:'bidding',trick:[],history:[],trickNumber:1,privateReady:false};
}
export function playCallBreak(g:Round,a:Action,totals=[0,0,0,0]):Round{
  if(g.result)throw Error('Deal finished.');const p=g.players[g.current];
  if(a.type==='bid'){
    if(g.phase!=='bidding'||p.bid!==undefined||!Number.isInteger(a.value)||a.value<1||a.value>8)throw Error('Choose a call from 1 to 8 during bidding.');
    const players=g.players.map(v=>v.id===p.id?{...v,bid:a.value}:v),allBid=players.every(v=>v.bid!==undefined);
    return {...g,players,current:allBid?(g.dealer+1)%4:(g.current+1)%4,phase:allBid?'playing':'bidding',privateReady:false};
  }
  if(g.phase!=='playing')throw Error('Finish bidding before playing.');
  const card=legalCallBreakCards(p.hand,g.trick).find(c=>c.id===a.id);if(!card)throw Error('Choose a legal card from your hand.');
  const players=g.players.map(v=>v.id===p.id?{...v,hand:v.hand.filter(c=>c.id!==card.id)}:v),trick=[...g.trick,{playerId:p.id,card}];
  if(trick.length<4)return {...g,players,trick,current:(g.current+1)%4,privateReady:false};
  const winner=callBreakTrickWinner(trick),won=players.map(v=>v.id===winner?{...v,tricks:v.tricks+1}:v),history=[...g.history,trick];
  if(g.trickNumber===13){const points=won.map(v=>scoreCallBreakDeal(v.bid!,v.tricks));return {...g,players:won,trick:[],history,current:winner,privateReady:false,result:{points,totals:totals.map((v,i)=>Number((v+points[i]).toFixed(1)))}};}
  return {...g,players:won,trick:[],history,trickNumber:g.trickNumber+1,current:winner,privateReady:false};
}

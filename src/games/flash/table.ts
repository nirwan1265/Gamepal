import type { Source } from '../deckPrep';
import {compareFlashHands,dealFlash,flashHandLabels,legalBetRange,rankFlashHand,type FlashCard,type FlashSequenceRule} from './engine';
export type PlayerStatus='blind'|'seen'|'folded'|'out';
export type FlashPlayer={id:number;name:string;hand:FlashCard[];status:PlayerStatus;balance:number;roundStartBalance:number;contribution:number;revealed?:string[]};
export type ResultRow={id:number;name:string;status:PlayerStatus;hand:FlashCard[];handLabel:string;contribution:number;change:number;balance:number};
export type SideShow = { requester: number; target: number };
export type SideShowResult = SideShow & { loser?: number };
export type FlashRound={players:FlashPlayer[];dealer:number;currentPlayer:number;pot:number;currentStake:number;turnReady:boolean;turns:number;winnerId?:number;result?:ResultRow[];endReason?:string;lastBettor?:number;sideShow?:SideShow;sideShowResult?:SideShowResult};
export type FlashAction={type:'see'; id?:string}|{type:'bet';amount:number}|{type:'fold'}|{type:'show'}|
  {type:'side-show'}|{type:'answer-side-show'; accept:boolean};
export function findSeat(ids:number[],from:number,include=false){const sorted=[...ids].sort((a,b)=>a-b);return include&&sorted.includes(from)?from:sorted.find(id=>id>from)??sorted[0];}
export function createFlashRound(names:string[],boot:number,balances=names.map(()=>0),dealer=names.length-1,random: Source<FlashCard>=Math.random):FlashRound{
  if(!Number.isSafeInteger(boot)||boot<1)throw Error('Choose a positive whole-number boot.');
  const hands=dealFlash(names.length,random,(dealer+1)%names.length);
  return {players:names.map((name,id)=>({id,name,hand:hands[id],status:'blind',balance:(balances[id]??0)-boot,roundStartBalance:balances[id]??0,contribution:boot})),dealer,currentPlayer:(dealer+1)%names.length,pot:boot*names.length,currentStake:boot,turnReady:false,turns:0};
}

export function sideShowOpponent(round: FlashRound): FlashPlayer | undefined {
  if (round.result || round.sideShow || round.lastBettor === undefined || round.lastBettor === round.currentPlayer ||
    round.players[round.currentPlayer].status !== 'seen' ||
    round.players.filter(player => player.status === 'blind' || player.status === 'seen').length < 3) return;
  const previous = round.players[round.lastBettor];
  if (previous?.status === 'seen') return previous;
}

export function playFlash(g:FlashRound,a:FlashAction,rule:FlashSequenceRule):FlashRound{
  if(g.result)throw Error('Deal finished.');
  const p=g.players[g.currentPlayer];if(p.status!=='seen'&&p.status!=='blind')throw Error('Inactive player.');
  const replace=(v:FlashPlayer)=>g.players.map(x=>x.id===p.id?v:x);
  const finish=(next:FlashRound,winnerId:number,endReason:string):FlashRound=>{
    const players=next.players.map(v=>v.id===winnerId?{...v,balance:v.balance+next.pot}:v);
    return {...next,players,winnerId,endReason,turnReady:false,result:players.map(v=>({...v,handLabel:flashHandLabels[rankFlashHand(v.hand,rule).category],change:v.balance-v.roundStartBalance}))};
  };
  const advance=(next:FlashRound, from = p.id)=>({...next,currentPlayer:findSeat(next.players.filter(v=>v.status==='blind'||v.status==='seen').map(v=>v.id),from),turnReady:false,turns:g.turns+1});
  if (a.type === 'answer-side-show') {
    const request = g.sideShow;
    if (!request || request.target !== p.id) throw Error('No side show to answer.');
    const requester = g.players[request.requester];
    const loser = a.accept
      ? (compareFlashHands(requester.hand, p.hand, rule) > 0 ? p.id : requester.id)
      : undefined;
    const players = g.players.map(player => player.id === loser ? { ...player, status: 'folded' as const } : player);
    return advance({ ...g, players, sideShow: undefined, sideShowResult: { ...request, loser } }, request.requester);
  }
  if (g.sideShow) throw Error('Answer the side show first.');
  if(a.type==='see'){
    if (a.id !== undefined && !p.hand.some(card => card.id === a.id)) throw Error('Choose one of your cards.');
    const revealed = p.revealed ?? (p.status === 'seen' ? p.hand.map(card => card.id) : []);
    const next = a.id === undefined ? p.hand.map(card => card.id) : [...revealed, a.id];
    if (a.id === undefined ? revealed.length === p.hand.length : revealed.includes(a.id)) throw Error('Already seen.');
    return {...g,players:replace({...p,status:'seen',revealed:next})};
  }
  if (a.type === 'side-show') {
    const opponent = sideShowOpponent(g);
    if (!opponent) throw Error('Side show needs a seen previous bettor and at least three active players.');
    const amount = g.currentStake * 2;
    return { ...g, pot: g.pot + amount, lastBettor: p.id, turnReady: false, currentPlayer: opponent.id,
      sideShow: { requester: p.id, target: opponent.id }, sideShowResult: undefined,
      players: replace({ ...p, balance: p.balance - amount, contribution: p.contribution + amount }) };
  }
  if(a.type==='fold'){
    const next={...g,sideShowResult:undefined,players:replace({...p,status:'folded'})};const live=next.players.filter(v=>v.status==='blind'||v.status==='seen');
    return live.length===1?finish(next,live[0].id,'Everyone else packed.'):advance(next);
  }
  if(a.type==='show'){
    const live=g.players.filter(v=>v.status==='blind'||v.status==='seen');if(live.length!==2)throw Error('Show requires two active players.');
    const opponent=live.find(v=>v.id!==p.id)!;
    if(p.status==='seen'&&opponent.status==='blind')throw Error('A seen player cannot demand a show from a blind player.');
    const amount=g.currentStake*(p.status==='seen'?2:1),comparison=compareFlashHands(p.hand,opponent.hand,rule);
    return finish({...g,pot:g.pot+amount,players:replace({...p,balance:p.balance-amount,contribution:p.contribution+amount})},comparison>0?p.id:opponent.id,comparison===0?'Cards shown. Exact tie: the player who paid for the show loses.':'Cards shown.');
  }
  const range=legalBetRange(g.currentStake,p.status==='seen',Infinity)!;
  if(!Number.isFinite(a.amount)||!Number.isInteger(a.amount)||a.amount<range.min||a.amount>range.max)throw Error(`Choose a bet from ${range.min} to ${range.max} chips.`);
  return advance({...g,pot:g.pot+a.amount,lastBettor:p.id,sideShowResult:undefined,currentStake:p.status==='seen'?a.amount/2:a.amount,players:replace({...p,balance:p.balance-a.amount,contribution:p.contribution+a.amount})});
}

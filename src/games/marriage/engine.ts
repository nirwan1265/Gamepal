import {dealMarriage,type MarriageCard as Card} from './deck';
import {replaceFinalGroupCard,validateOpeningGroup,validateFinalGroup,type OpeningGroupKind,type FinalGroupKind} from './rules';
import {scorePlayerMaal,settleRound,type SettlementRow} from './scoring';
export type OpeningGroup={cards:Card[];kind:OpeningGroupKind;isInitialTunnella:boolean};
export type FinalGroup={cards:Card[];kind:FinalGroupKind};
export type Player={id:number;name:string;hand:Card[];dealtCardIds:string[];openingGroups:OpeningGroup[];finalGroups:FinalGroup[];hasSeenMaal:boolean;hasDrawnOnce:boolean};
export type Round={players:Player[];stock:Card[];discardPile:Card[];currentPlayer:number;handVisible:boolean;hasDrawn:boolean;drawnCardId?:string;maalCard?:Card;winnerId?:number;result?:SettlementRow[]};
export type MarriageAction =
  | { type: 'group'; ids: string[] }
  | { type: 'extend-final'; groupIndex: number; cardId: string }
  | { type: 'swap-hand-final'; groupIndex: number; cardId: string; targetCardId: string }
  | { type: 'move-final'; fromGroupIndex: number; toGroupIndex: number; cardId: string }
  | { type: 'swap-final'; fromGroupIndex: number; toGroupIndex: number; cardId: string; targetCardId: string }
  | { type: 'return-final'; groupIndex: number; cardId?: string }
  | { type: 'see-maal' }
  | { type: 'draw'; source: 'stock' | 'discard' }
  | { type: 'discard'; id: string }
  | { type: 'win' };
export function createRound(names:string[],random=Math.random):Round{
  const deal=dealMarriage(names.length,random);
  return {players:deal.hands.map((hand,id)=>({id,name:names[id],hand,dealtCardIds:hand.map(c=>c.id),openingGroups:[],finalGroups:[],hasSeenMaal:false,hasDrawnOnce:false})),stock:deal.stock,discardPile:[deal.firstDiscard],currentPlayer:0,handVisible:false,hasDrawn:false};
}

// Updating the arrangement preserves a draw made since the history snapshot.
export function restoreFinalGroupEdit(round: Round, target: Round, source: Round): Round | undefined {
  const seat = target.currentPlayer;
  if (round.winnerId !== undefined || round.currentPlayer !== seat) return;
  const player = round.players[seat];
  const targetPlayer = target.players[seat];
  const sourcePlayer = source.players[seat];
  if (source.currentPlayer !== seat || targetPlayer.finalGroups === sourcePlayer.finalGroups ||
    player.finalGroups !== sourcePlayer.finalGroups) return;

  let hand = targetPlayer.hand;
  if (round !== source) {
    const drawn = player.hand.at(-1);
    if (source.hasDrawn || !round.hasDrawn || !drawn || drawn.id !== round.drawnCardId ||
      player.hand.length !== sourcePlayer.hand.length + 1 ||
      sourcePlayer.hand.some((card, index) => player.hand[index] !== card) ||
      round.players.some((other, index) => index !== seat && other !== source.players[index])) return;
    hand = [...hand, drawn];
  }

  const restored = { ...player, hand, finalGroups: targetPlayer.finalGroups };
  return { ...round, players: round.players.map((other, index) => index === seat ? restored : other) };
}

export function playMarriage(g:Round,a:MarriageAction,options:{randomIndex?:(length:number)=>number;balances?:number[];stake?:number}={}):Round{
  if(g.winnerId!==undefined)throw Error('Round finished.');
  const p=g.players[g.currentPlayer];
  const replace=(player:Player)=>g.players.map((v,i)=>i===g.currentPlayer?player:v);
  if (a.type === 'extend-final' || a.type === 'swap-hand-final') {
    if (!p.hasSeenMaal || !g.maalCard) throw Error('See maal before editing final groups.');
    const group = p.finalGroups[a.groupIndex];
    if (!Number.isInteger(a.groupIndex) || !group) throw Error('Choose a final group.');
    const card = p.hand.find(item => item.id === a.cardId);
    if (!card) throw Error('Choose a card from your hand.');
    const replacement = a.type === 'swap-hand-final' ? group.cards.find(item => item.id === a.targetCardId) : undefined;
    if (a.type === 'swap-hand-final' && !replacement) throw Error('Choose a card from the target group.');
    const cards = replacement ? replaceFinalGroupCard(group.cards, replacement.id, card) : [...group.cards, card];
    const validation = validateFinalGroup(cards, g.maalCard);
    if (!validation.valid) throw Error(replacement
      ? 'The target group must stay valid after the swap.' : 'That card does not fit this group.');
    if (!replacement && g.hasDrawn && p.hand.length === 1) throw Error('Leave one card loose to discard.');
    const hand = replacement ? replaceFinalGroupCard(p.hand, card.id, replacement) : p.hand.filter(item => item.id !== card.id);
    const finalGroups = p.finalGroups.map((item, index) => index === a.groupIndex ? { cards, kind: validation.kind } : item);
    return { ...g, players: replace({ ...p, hand, finalGroups }) };
  }
  if (a.type === 'move-final' || a.type === 'swap-final') {
    if (!p.hasSeenMaal || !g.maalCard) throw Error('See maal before editing final groups.');
    const source = p.finalGroups[a.fromGroupIndex];
    const target = p.finalGroups[a.toGroupIndex];
    if (!Number.isInteger(a.fromGroupIndex) || !Number.isInteger(a.toGroupIndex) || !source || !target ||
      a.fromGroupIndex === a.toGroupIndex) throw Error('Choose two different final groups.');
    const card = source.cards.find(item => item.id === a.cardId);
    if (!card) throw Error('Choose a card from the original group.');
    const replacement = a.type === 'swap-final' ? target.cards.find(item => item.id === a.targetCardId) : undefined;
    if (a.type === 'swap-final' && !replacement) throw Error('Choose a card from the target group.');

    const sourceCards = replacement
      ? replaceFinalGroupCard(source.cards, card.id, replacement) : source.cards.filter(item => item.id !== card.id);
    const sourceValidation = validateFinalGroup(sourceCards, g.maalCard);
    if (!sourceValidation.valid) throw Error(`The original group must stay valid after the ${replacement ? 'swap' : 'move'}.`);
    const targetCards = replacement ? replaceFinalGroupCard(target.cards, replacement.id, card) : [...target.cards, card];
    const targetValidation = validateFinalGroup(targetCards, g.maalCard);
    if (!targetValidation.valid) throw Error(replacement
      ? 'The target group must stay valid after the swap.' : 'That card does not fit the target group.');

    const finalGroups = [...p.finalGroups];
    finalGroups[a.fromGroupIndex] = { cards: sourceCards, kind: sourceValidation.kind };
    finalGroups[a.toGroupIndex] = { cards: targetCards, kind: targetValidation.kind };
    return { ...g, players: replace({ ...p, finalGroups }) };
  }
  if (a.type === 'return-final') {
    if (!p.hasSeenMaal || !g.maalCard) throw Error('See maal before editing final groups.');
    const group = p.finalGroups[a.groupIndex];
    if (!Number.isInteger(a.groupIndex) || !group) throw Error('Choose a final group.');
    const finalGroups = [...p.finalGroups];
    let returned = group.cards;
    if (a.cardId !== undefined) {
      const card = group.cards.find(card => card.id === a.cardId);
      if (!card) throw Error('Choose a card from this final group.');
      const remaining = group.cards.filter(item => item.id !== card.id);
      const validation = validateFinalGroup(remaining, g.maalCard);
      if (validation.valid) {
        finalGroups[a.groupIndex] = { cards: remaining, kind: validation.kind };
        returned = [card];
      }
    }
    if (returned === group.cards) finalGroups.splice(a.groupIndex, 1);
    return { ...g, players: replace({ ...p, hand: [...p.hand, ...returned], finalGroups }) };
  }
  if(a.type==='group'){
    if(g.hasDrawn&&!p.hasSeenMaal)throw Error('Build opening groups before drawing.');
    const cards=a.ids.map(id=>p.hand.find(c=>c.id===id));
    if(new Set(a.ids).size!==a.ids.length||cards.some(c=>!c))throw Error('Choose distinct cards from your hand.');
    const selected=cards as Card[];
    if(!p.hasSeenMaal){
      if(p.openingGroups.length>=3)throw Error('Show your three groups to see maal.');
      const v=validateOpeningGroup(selected);if(!v.valid)throw Error(v.reason);
      return {...g,players:replace({...p,hand:p.hand.filter(c=>!a.ids.includes(c.id)),openingGroups:[...p.openingGroups,{cards:selected,kind:v.kind,isInitialTunnella:v.kind==='tunnella'&&!p.hasDrawnOnce&&selected.every(c=>p.dealtCardIds.includes(c.id))}]})};
    }
    if(!g.maalCard)throw Error('See maal first.');
    const v=validateFinalGroup(selected,g.maalCard);if(!v.valid)throw Error(v.reason);
    if(g.hasDrawn&&selected.length===p.hand.length)throw Error('Leave one card loose to discard.');
    return {...g,players:replace({...p,hand:p.hand.filter(c=>!a.ids.includes(c.id)),finalGroups:[...p.finalGroups,{cards:selected,kind:v.kind}]})};
  }
  if(a.type==='see-maal'){
    if(g.hasDrawn||p.hasSeenMaal||p.openingGroups.length!==3)throw Error('Show three opening groups before drawing.');
    let stock=g.stock,maalCard=g.maalCard;
    if(!maalCard){
      if(!stock.length)throw Error('No stock remains to choose maal.');
      const index=options.randomIndex?.(stock.length)??0;
      if(!Number.isInteger(index)||index<0||index>=stock.length)throw Error('Invalid maal selection.');
      maalCard=stock[index];stock=[...stock.slice(0,index),...stock.slice(index+1),maalCard];
    }
    return {...g,stock,maalCard,players:replace({...p,hasSeenMaal:true})};
  }
  if(a.type==='draw'){
    if(g.hasDrawn)throw Error('Draw only once.');
    const card=a.source==='stock'?g.stock[0]:g.discardPile.at(-1);
    if(!card)throw Error('That pile is empty.');
    return {...g,stock:a.source==='stock'?g.stock.slice(1):g.stock,discardPile:a.source==='discard'?g.discardPile.slice(0,-1):g.discardPile,hasDrawn:true,drawnCardId:card.id,players:replace({...p,hand:[...p.hand,card],hasDrawnOnce:true})};
  }
  if(!g.hasDrawn)throw Error('Draw before discarding.');
  if(a.type==='win'){
    if(!p.hasSeenMaal||!g.maalCard||p.hand.length!==1)throw Error('Group all cards, then draw and discard the last card.');
    const result=settleRound(g.players.map(player=>{
      const maal=scorePlayerMaal(player,g.maalCard!,player.id===p.id ? [] : player.hand);
      return {id:player.id,name:player.name,balance:options.balances?.[player.id]??0,hasSeenMaal:player.hasSeenMaal,maalPoints:player.hasSeenMaal?maal.total:0,breakdown:player.hasSeenMaal?maal.items:[]};
    }),p.id,options.stake??1);
    return {...g,players:replace({...p,hand:[]}),discardPile:[...g.discardPile,p.hand[0]],winnerId:p.id,result,drawnCardId:undefined};
  }
  const card=p.hand.find(c=>c.id===a.id);if(!card)throw Error('Choose a card in your hand.');
  return {...g,players:replace({...p,hand:p.hand.filter(c=>c.id!==a.id)}),discardPile:[...g.discardPile,card],currentPlayer:(g.currentPlayer+1)%g.players.length,hasDrawn:false,drawnCardId:undefined,handVisible:false};
}

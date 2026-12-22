import type { Source } from '../deckPrep';
import {dealMarriage,shuffleCards,type MarriageCard as Card} from './deck';
import {DUBLI_TO_SEE,DUBLI_TO_WIN,splitDubliPairs,replaceFinalGroupCard,validateOpeningGroup,validateFinalGroup,type OpeningGroupKind,type FinalGroupKind} from './rules';
import {DUBLI_WIN_BONUS,scorePlayerMaal,settleRound,type SettlementRow} from './scoring';
export type OpeningGroup={cards:Card[];kind:OpeningGroupKind;isInitialTunnella:boolean;formedAfterMaal?:boolean};
export type FinalGroup={cards:Card[];kind:FinalGroupKind};
export type Player={id:number;name:string;hand:Card[];dealtCardIds:string[];openingGroups:OpeningGroup[];finalGroups:FinalGroup[];hasSeenMaal:boolean;hasDrawnOnce:boolean;hasDiscarded?:boolean;dubli?:boolean;dublis?:Card[][];openingNeedsShow?:boolean};
export type Round={players:Player[];stock:Card[];discardPile:Card[];currentPlayer:number;firstPlayer?:number;handVisible:boolean;hasDrawn:boolean;drawnCardId?:string;maalCard?:Card;winnerId?:number;result?:SettlementRow[]};
type PlayOptions = { randomIndex?: (length: number) => number; random?: () => number; balances?: number[]; stake?: number };
export type MarriageGroupAction =
  | { type: 'toggle-dubli' }
  | { type: 'return-opening'; groupIndex: number }
  | { type: 'group'; ids: string[] }
  | { type: 'extend-final'; groupIndex: number; cardId: string }
  | { type: 'swap-hand-final'; groupIndex: number; cardId: string; targetCardId: string }
  | { type: 'move-final'; fromGroupIndex: number; toGroupIndex: number; cardId: string }
  | { type: 'swap-final'; fromGroupIndex: number; toGroupIndex: number; cardId: string; targetCardId: string }
  | { type: 'return-final'; groupIndex: number; cardId?: string }
  | { type: 'return-dubli'; groupIndex: number };
export type MarriageAction = MarriageGroupAction
  | { type: 'see-maal' }
  | { type: 'draw'; source: 'stock' | 'discard' }
  | { type: 'discard'; id: string }
  | { type: 'win'; id?: string };
export function createRound(names:string[],random: Source<Card>=Math.random, firstPlayer=0):Round{
  const deal=dealMarriage(names.length,random,firstPlayer);
  return {players:deal.hands.map((hand,id)=>({id,name:names[id],hand,dealtCardIds:hand.map(c=>c.id),openingGroups:[],finalGroups:[],hasSeenMaal:false,hasDrawnOnce:false})),stock:deal.stock,discardPile:[deal.firstDiscard],currentPlayer:firstPlayer,firstPlayer,handVisible:false,hasDrawn:false};
}

export function nextMarriageSeat(seat: number, playerCount: number): number {
  return (seat + 1) % playerCount;
}

export function usesFinalGroups(player: Player): boolean {
  return player.hasSeenMaal && !player.dubli && !player.openingNeedsShow;
}

export function marriageMaalReady(player: Player): boolean {
  return player.dubli ? !player.hasSeenMaal && (player.dublis?.length ?? 0) >= DUBLI_TO_SEE
    : !usesFinalGroups(player) && player.openingGroups.length === 3;
}

export function canDeclareMarriage(player: Player): boolean {
  return usesFinalGroups(player) && player.hand.length === 1;
}

// Updating the arrangement preserves a draw made since the history snapshot.
export function restoreFinalGroupEdit(round: Round, target: Round, source: Round, privateSeat?: number): Round | undefined {
  const seat = privateSeat ?? target.currentPlayer;
  if (round.winnerId !== undefined || (privateSeat === undefined && round.currentPlayer !== seat)) return;
  const player = round.players[seat];
  const targetPlayer = target.players[seat];
  const sourcePlayer = source.players[seat];
  if (targetPlayer.finalGroups === sourcePlayer.finalGroups ||
    player.finalGroups !== sourcePlayer.finalGroups) return;

  let hand = targetPlayer.hand;
  if (player !== sourcePlayer) {
    const drawn = player.hand.at(-1);
    if ((source.currentPlayer === seat && source.hasDrawn) || round.currentPlayer !== seat ||
      !round.hasDrawn || !drawn || drawn.id !== round.drawnCardId ||
      player.hand.length !== sourcePlayer.hand.length + 1 ||
      sourcePlayer.hand.some((card, index) => player.hand[index] !== card)) return;
    hand = [...hand, drawn];
  }

  const restored = { ...player, hand, finalGroups: targetPlayer.finalGroups };
  return { ...round, players: round.players.map((other, index) => index === seat ? restored : other) };
}

export function drawableStockCount(round: Round): number {
  const reservedTiplu = round.maalCard && round.stock.at(-1)?.id === round.maalCard.id;
  return round.stock.length - Number(Boolean(reservedTiplu));
}

export function availableStockCount(round: Round): number {
  return drawableStockCount(round) || Math.max(0, round.discardPile.length - 1);
}

function replenishStock(round: Round, random?: () => number): Round {
  if (drawableStockCount(round) > 0 || round.discardPile.length < 2) return round;
  // The latest discard stays face-up and the Tiplu stays underneath the shuffled stock.
  return {
    ...round,
    stock: [...shuffleCards(round.discardPile.slice(0, -1), random), ...round.stock],
    discardPile: round.discardPile.slice(-1),
  };
}

export function isMarriageGroupAction(action: MarriageAction): action is MarriageGroupAction {
  return action.type === 'return-opening' || action.type === 'toggle-dubli' || action.type === 'group' || action.type === 'extend-final' || action.type === 'swap-hand-final' ||
    action.type === 'move-final' || action.type === 'swap-final' || action.type === 'return-final' || action.type === 'return-dubli';
}

// Private edits never draw, reveal maal or settle a round.
export function editMarriageGroups(round: Round, seat: number, action: MarriageGroupAction): Round {
  if (round.winnerId !== undefined) throw Error('Round finished.');
  const player = round.players[seat];
  if (!player) throw Error('Choose a player.');
  if (action.type === 'toggle-dubli' && player.hasSeenMaal) throw Error('Wait for your turn to change routes.');
  const arranged = arrangeGroups(round, seat, action);
  if (player.dubli && action.type === 'group' && arranged.players[seat].dublis?.length === DUBLI_TO_WIN) {
    throw Error('Wait for your turn to lay down the winning Dubli pair.');
  }
  return arranged;
}

function arrangeGroups(g: Round, seat: number, a: MarriageGroupAction): Round {
  const p = g.players[seat];
  const hasDrawn = g.currentPlayer === seat && g.hasDrawn;
  const replace = (player: Player) => g.players.map((other, index) => index === seat ? player : other);
  if (a.type === 'toggle-dubli') {
    const hand = [...p.hand, ...p.openingGroups.flatMap(group => group.cards),
      ...p.finalGroups.flatMap(group => group.cards), ...(p.dublis ?? []).flat()];
    return { ...g, players: replace({ ...p, hand, dubli: !p.dubli, dublis: [],
      openingGroups: [], finalGroups: [], openingNeedsShow: p.hasSeenMaal }) };
  }
  if (a.type === 'return-opening') {
    const group = p.openingGroups[a.groupIndex];
    if (!group || usesFinalGroups(p)) throw Error('Choose an unshown opening group.');
    return { ...g, players: replace({ ...p, hand: [...p.hand, ...group.cards],
      openingGroups: p.openingGroups.filter((_, index) => index !== a.groupIndex) }) };
  }
  if (a.type === 'return-dubli') {
    const pair = p.dublis?.[a.groupIndex];
    if (!p.dubli || !pair) throw Error('Choose a Dubli pair to return.');
    return { ...g, players: replace({ ...p, hand: [...p.hand, ...pair], dublis: p.dublis!.filter((_, index) => index !== a.groupIndex) }) };
  }
  if (a.type === 'extend-final' || a.type === 'swap-hand-final') {
    if (!usesFinalGroups(p) || !g.maalCard) throw Error('See maal before editing final groups.');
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
    if (!replacement && hasDrawn && p.hand.length === 1) throw Error('Leave one card loose to discard.');
    const hand = replacement ? replaceFinalGroupCard(p.hand, card.id, replacement) : p.hand.filter(item => item.id !== card.id);
    const finalGroups = p.finalGroups.map((item, index) => index === a.groupIndex ? { cards, kind: validation.kind } : item);
    return { ...g, players: replace({ ...p, hand, finalGroups }) };
  }
  if (a.type === 'move-final' || a.type === 'swap-final') {
    if (!usesFinalGroups(p) || !g.maalCard) throw Error('See maal before editing final groups.');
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
    if (!usesFinalGroups(p) || !g.maalCard) throw Error('See maal before editing final groups.');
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
  const cards = a.ids.map(id => p.hand.find(card => card.id === id));
  if (new Set(a.ids).size !== a.ids.length || cards.some(card => !card)) throw Error('Choose distinct cards from your hand.');
  const selected = cards as Card[];
  const hand = p.hand.filter(card => !a.ids.includes(card.id));
  if (p.dubli) {
    const dublis = [...(p.dublis ?? []), ...splitDubliPairs(selected)];
    if (dublis.length > DUBLI_TO_WIN) throw Error('You can lay down up to eight Dubli pairs.');
    if (dublis.length < DUBLI_TO_WIN && hasDrawn && !hand.length) throw Error('Leave one card loose to discard.');
    return { ...g, players: replace({ ...p, hand, dublis }) };
  }
  if (!usesFinalGroups(p)) {
    if (p.openingGroups.length >= 3) throw Error('Show your three groups to see maal.');
    const validation = validateOpeningGroup(selected);
    if (!validation.valid) throw Error(validation.reason);
    if (hasDrawn && !hand.length) throw Error('Leave one card loose to discard.');
    const isInitialTunnella = validation.kind === 'tunnella' && !p.hasDrawnOnce && selected.every(card => p.dealtCardIds.includes(card.id));
    const openingGroups = [...p.openingGroups, { cards: selected, kind: validation.kind, isInitialTunnella, formedAfterMaal: p.hasSeenMaal }];
    return { ...g, players: replace({ ...p, hand, openingGroups }) };
  }
  if (!g.maalCard) throw Error('See maal first.');
  const validation = validateFinalGroup(selected, g.maalCard);
  if (!validation.valid) throw Error(validation.reason);
  if (hasDrawn && !hand.length) throw Error('Leave one card loose to discard.');
  const finalGroups = [...p.finalGroups, { cards: selected, kind: validation.kind }];
  return { ...g, players: replace({ ...p, hand, finalGroups }) };
}

export type MaalCut = { count: number; choose: (index: number) => Round };

function revealMaal(g: Round, seat: number, options: PlayOptions, settle = false): Round | MaalCut {
  const complete = (round: Round) => settle ? finishRound(round, options) : round;
  const players = g.players.map((player, index) => index === seat
    ? { ...player, hasSeenMaal: true, openingNeedsShow: false } : player);
  if (g.maalCard) return complete({ ...g, players });
  const replenished = replenishStock(g, options.random);
  const { stock } = replenished;
  if (!stock.length) throw Error('No stock remains to choose maal.');
  // Freeze the replenished order before showing the backs. Only a position is public.
  return {
    count: stock.length,
    choose(index) {
      if (!Number.isInteger(index) || index < 0 || index >= stock.length) throw Error('Invalid maal selection.');
      const maalCard = stock[index];
      return complete({ ...replenished, stock: [...stock.slice(0, index), ...stock.slice(index + 1), maalCard], maalCard, players });
    },
  };
}

function finishRound(round: Round, options: PlayOptions): Round {
  const winner = round.players[round.currentPlayer];
  const tiplu = round.maalCard;
  if (!tiplu) throw Error('See maal before declaring.');
  const result = settleRound(round.players.map(player => {
    const maal = scorePlayerMaal(player, tiplu);
    return { id: player.id, name: player.name, balance: options.balances?.[player.id] ?? 0,
      hasSeenMaal: player.hasSeenMaal, maalPoints: player.hasSeenMaal ? maal.total : 0, breakdown: player.hasSeenMaal ? maal.items : [] };
  }), winner.id, options.stake ?? 1, winner.dubli ? DUBLI_WIN_BONUS : 0);
  return { ...round, winnerId: winner.id, result, drawnCardId: undefined };
}

export function playMarriage(g: Round, a: MarriageAction, options: PlayOptions = {}): Round {
  const result = prepareMarriagePlay(g, a, options);
  return 'choose' in result ? result.choose(options.randomIndex?.(result.count) ?? 0) : result;
}

export function prepareMarriagePlay(g: Round, a: MarriageAction, options: PlayOptions = {}): Round | MaalCut {
  if(g.winnerId!==undefined)throw Error('Round finished.');
  const p=g.players[g.currentPlayer];
  const replace=(player:Player)=>g.players.map((v,i)=>i===g.currentPlayer?player:v);
  if (isMarriageGroupAction(a)) {
    const arranged = arrangeGroups(g, g.currentPlayer, a);
    if (a.type !== 'group' || !p.dubli || arranged.players[g.currentPlayer].dublis?.length !== DUBLI_TO_WIN) return arranged;
    return p.hasSeenMaal ? finishRound(arranged, options) : revealMaal(arranged, g.currentPlayer, options, true);
  }
  if(a.type==='see-maal'){
    if (!marriageMaalReady(p)) throw Error(p.dubli ? 'Show seven Dubli pairs to see maal.' : 'Show three opening groups to see maal.');
    if (p.hasDiscarded) throw Error('Discard a card on this turn to see maal.');
    return revealMaal(g, p.id, options);
  }
  if(a.type==='draw'){
    if(g.hasDrawn)throw Error('Draw only once.');
    const fromStock = a.source === 'stock';
    const source = fromStock ? replenishStock(g, options.random) : g;
    if (fromStock && !drawableStockCount(source)) throw Error('That pile is empty.');
    const card=fromStock?source.stock[0]:source.discardPile.at(-1);
    if(!card)throw Error('That pile is empty.');
    return {...source,stock:fromStock?source.stock.slice(1):source.stock,discardPile:fromStock?source.discardPile:source.discardPile.slice(0,-1),hasDrawn:true,drawnCardId:card.id,players:replace({...p,hand:[...p.hand,card],hasDrawnOnce:true})};
  }
  if(!g.hasDrawn)throw Error('Draw before discarding.');
  if(a.type==='win'){
    if (!canDeclareMarriage(p)) throw Error(p.dubli ? 'Lay down eight Dubli pairs to win.' : 'Group all cards, then draw and discard the last card.');
    const discard = a.id ? p.hand.find(card => card.id === a.id) : p.hand.find(card => card.id === g.drawnCardId) ?? p.hand.at(-1);
    if (!discard) throw Error('Choose a loose card to discard.');
    const hand = p.hand.filter(card => card.id !== discard.id);
    return finishRound({ ...g, players: replace({ ...p, hand }), discardPile: [...g.discardPile, discard] }, options);
  }
  const card=p.hand.find(c=>c.id===a.id);if(!card)throw Error('Choose a card in your hand.');
  const next = replenishStock({...g,players:replace({...p,hand:p.hand.filter(c=>c.id!==a.id),hasDiscarded:true}),discardPile:[...g.discardPile,card],currentPlayer:nextMarriageSeat(g.currentPlayer,g.players.length),hasDrawn:false,drawnCardId:undefined,handVisible:false}, options.random);
  return marriageMaalReady(p) && (next.maalCard || availableStockCount(next))
    ? revealMaal(next, p.id, options) : next;
}

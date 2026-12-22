import type { Source } from '../deckPrep';
import { dealJokerHands, nextJokerPlayer, removeRankPairs, shuffleJokerCards, type JokerCard, type JokerPair } from './engine';
export type Player={id:number;name:string;hand:JokerCard[];pairs:number};
export type JokerDraw = {
  index: number;
  card: JokerCard;
  pair?: JokerPair;
};
export type JokerDiscard = { seat: number; cards: JokerPair };
export type Game={pendingPair?: "opening" | "draw";players:Player[];discardPile:JokerDiscard[];current:number;privateReady:boolean;loserId?:number;message?:string;lastDraw?:JokerDraw};
function normalize(g:Game):Game{
  const live=g.players.filter(p=>p.hand.length);
  if(live.length===1)return {...g,loserId:live[0].id,privateReady:false};
  if(!g.players[g.current].hand.length)return {...g,current:nextJokerPlayer(g.players,g.current)!,privateReady:false};
  return g;
}
function openingTurn(game: Game): Game {
  const current = game.players.findIndex(p => removeRankPairs(p.hand).pairsRemoved > 0);
  if (current < 0) return normalize({ ...game, current: 0, pendingPair: undefined });
  return { ...game, current, pendingPair: 'opening', privateReady: false };
}

export function createJokerGame(names: string[], random: Source<JokerCard> = Math.random, humanSeats: readonly number[] = []): Game {
  if (names.length !== 4) throw Error('Joker needs exactly four players.');
  const discardPile: JokerDiscard[] = [];
  const players = dealJokerHands(random).map((hand, id) => {
    if (humanSeats.includes(id)) return { id, name: names[id], hand, pairs: 0 };
    const removed = removeRankPairs(hand);
    for (const cards of removed.pairs) discardPile.push({ seat: id, cards });
    return { id, name: names[id], hand: removed.hand, pairs: removed.pairsRemoved };
  });
  return openingTurn({ players, discardPile, current: 0, privateReady: false });
}

export function selectedJokerPair(hand: JokerCard[], ids: readonly string[]): JokerPair | undefined {
  if (ids.length !== 2 || ids[0] === ids[1]) return;
  const [a,b] = ids.map(id => hand.find(card => card.id === id));
  if (!a || !b || a.rank === 'JOKER' || b.rank === 'JOKER' || a.rank !== b.rank) return;
  return [a,b];
}

export function discardJokerPair(game: Game, ids: readonly string[]): Game {
  const seat = game.current;
  const pair = selectedJokerPair(game.players[seat].hand, ids);
  if (!game.pendingPair || !pair || game.loserId !== undefined) throw Error('Select two cards of the same rank.');
  const players = game.players.map(p => p.id !== seat ? p : {
    ...p, hand: p.hand.filter(card => !ids.includes(card.id)), pairs: p.pairs + 1,
  });
  const next: Game = { ...game, players, pendingPair: undefined, privateReady: false,
    discardPile: [...game.discardPile, {seat, cards: pair}], lastDraw: undefined, message: undefined };
  if (game.pendingPair === 'opening') return openingTurn(next);
  return normalize({ ...next, current: nextJokerPlayer(players, seat)! });
}

export function prepareJokerTurn(g:Game,random=Math.random):Game{
  if(g.loserId!==undefined)throw Error('Round finished.');
  if(g.pendingPair || g.privateReady)return g;
  const target=nextJokerPlayer(g.players,g.current);
  if(target===undefined||target===g.current)throw Error('No opponent available.');
  return {...g,privateReady:true,players:g.players.map(p=>p.id===target?{...p,hand:shuffleJokerCards(p.hand,random)}:p)};
}
export function drawJokerCard(g:Game,index:number,manual = false):Game{
  if(g.loserId!==undefined||g.pendingPair||!g.privateReady)throw Error('Begin an active turn before drawing.');
  const target=nextJokerPlayer(g.players,g.current);
  if(target===undefined||target===g.current)throw Error('No opponent available.');
  const source=g.players[target],p=g.players[g.current];
  if(!Number.isInteger(index)||index<0||index>=source.hand.length)throw Error('Choose an available face-down card.');
  const card = source.hand[index];
  const hand = [...p.hand, card];
  if (manual) {
    const players = g.players.map(v => v.id === p.id ? { ...v, hand }
      : v.id === target ? { ...v, hand: source.hand.filter((_,i) => i !== index) } : v);
    const next = { ...g, players, privateReady: false, lastDraw: {index,card}, message: undefined };
    if (p.hand.some(c => c.rank === card.rank)) return { ...next, pendingPair: 'draw' };
    return normalize({ ...next, current: nextJokerPlayer(players, p.id)! });
  }
  const paired=removeRankPairs(hand);
  const removedPair = paired.pairs[0];
  const pair: JokerDraw['pair'] = removedPair && [removedPair[1], removedPair[0]];
  const discardPile = pair ? [...g.discardPile, { seat: p.id, cards: pair }] : g.discardPile;
  const players=g.players.map(v=>v.id===p.id?{...v,hand:paired.hand,pairs:v.pairs+paired.pairsRemoved}:v.id===target?{...v,hand:v.hand.filter((_,i)=>i!==index)}:v);
  return normalize({...g,players,discardPile,current:nextJokerPlayer(players,g.current)!,privateReady:false,lastDraw:{index,card,pair},message:paired.pairsRemoved?`${p.name} made and discarded a pair.`:`${p.name} drew a card.`});
}

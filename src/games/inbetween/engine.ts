import type { Source } from '../deckPrep';
import { createFlashDeck, shuffleFlashCards, type FlashCard } from '../flash/engine';

export const preset = { id: 'nepali-in-between-v1', minPlayers: 2, maxPlayers: 17, rounds: 5 } as const;
const ranks = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
export function playable(posts: FlashCard[]) { return Math.abs(ranks.indexOf(posts[0].rank) - ranks.indexOf(posts[1].rank)) > 1; }
export function outcome(posts: FlashCard[], card: FlashCard): 'inside' | 'post' | 'outside' {
  const [low, high] = posts.map(c => ranks.indexOf(c.rank)).sort((a,b) => a-b);
  const value = ranks.indexOf(card.rank);
  return value === low || value === high ? 'post' : value > low && value < high ? 'inside' : 'outside';
}
export type WagerResult = { card: FlashCard; change: number; text: string };
type TurnResult = WagerResult | { card?: undefined; text: string };
export type Table = { names: string[]; ledger: number[]; pot: number; boot: number; doublePost: boolean; round: number; turn: number; posts: FlashCard[][]; played?: FlashCard[]; stock: FlashCard[]; result?: TurnResult; ended: boolean };
function deal(count: number, random: Source<FlashCard>) {
  const deck = typeof random === 'function' ? shuffleFlashCards(createFlashDeck(), random) : random;
  return { played: [], posts: Array.from({length: count}, (_, i) => [deck[i], deck[i+count]]), stock: deck.slice(count*2) };
}
export function start(names: string[], boot: number, doublePost: boolean, random: Source<FlashCard> = Math.random): Table {
  if(names.length < 2 || names.length > 17 || !Number.isSafeInteger(boot) || boot < 1 || boot > 1000) throw new Error('Use 2–17 players and a whole boot from 1–1000.');
  return { names, ledger: names.map(() => -boot), pot: names.length*boot, boot, doublePost, round: 1, turn: 0, ...deal(names.length, random), ended: false };
}
export function actor(t: Table) { return (t.round-1+t.turn)%t.names.length; }
export function bet(t: Table, amount: number): Table {
  if(t.ended || t.result) throw new Error('Turn is not open.');
  const id = actor(t);
  if(amount === 0) return {...t, result: {text: 'Passed — no wager.'}};
  if(!playable(t.posts[id]) || !Number.isSafeInteger(amount) || amount < t.boot || amount > t.pot) throw new Error('Choose a whole wager from boot to pot, or pass.');
  const card = t.stock[0];
  const landed = outcome(t.posts[id], card);
  const change = landed === 'inside' ? amount : -amount*(landed === 'post' && t.doublePost ? 2 : 1);
  let ledger = t.ledger.map((n,i) => n+(i===id ? change : 0));
  let pot = t.pot-change;
  const refill = pot === 0;
  if(refill) { ledger = ledger.map(n => n-t.boot); pot = t.boot*t.names.length; }
  return {...t, ledger, pot, played: [...(t.played ?? []), card], stock: t.stock.slice(1), result: {card, change, text: `${landed === 'inside' ? 'Inside — won' : landed === 'post' ? 'Hit a post — lost' : 'Outside — lost'} ${Math.abs(change)} chips.${refill ? ' Pot refilled: everyone paid the boot.' : ''}`}};
}
export function finish(t: Table): Table {
  if(t.ended) return t;
  return {...t, ledger: t.ledger.map(n => n+t.pot/t.names.length), pot: 0, ended: true};
}
export function advance(t: Table, random: Source<FlashCard> = Math.random): Table {
  if(!t.result || t.ended) throw new Error('Resolve the turn first.');
  if(t.turn+1 < t.names.length) return {...t, turn: t.turn+1, result: undefined};
  if(t.round === preset.rounds) return finish(t);
  return {...t, ...deal(t.names.length, random), round: t.round+1, turn: 0, result: undefined};
}

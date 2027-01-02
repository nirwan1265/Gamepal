// The practice hand of Flash in the welcome: you hold three aces, one player packs, the other
// stays to the end, and you win. The rules are the real ones; only the cards are chosen.
import { createFlashDeck, type FlashCard } from '../games/flash/engine';
import type { FlashAction, FlashRound } from '../games/flash/table';

export const lessonPlayers = 3;
const hands = [
  ['hearts-A', 'spades-A', 'diamonds-A'],
  ['clubs-4', 'hearts-9', 'spades-J'],
  ['diamonds-K', 'clubs-K', 'hearts-7'],
];
/** The pack with those hands on top, for a dealer in the last seat. */
export function lessonDeck(): FlashCard[] {
  const deck = createFlashDeck();
  const top = [0, 1, 2].flatMap((card) => hands.map((hand) => deck.find((c) => c.id === 'flash-' + hand[card])!));
  return [...top, ...deck.filter((c) => !top.includes(c))];
}
/** What the two others do. */
export function lessonMove(round: FlashRound): FlashAction {
  const p = round.players[round.currentPlayer];
  if (p.id === 1) return { type: 'fold' };
  return p.status === 'blind' ? { type: 'see' } : { type: 'bet', amount: round.currentStake * 2 };
}

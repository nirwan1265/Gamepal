import type { FlashCard } from '../flash/engine';
import {
  RULES_29, SUITS_29, canAsk29, canShowPair29, cardPoints, cardStrength, legalCards29,
  teamOf, visibleTrump, winningPlay, type Action29, type Round29,
} from './engine';

export const LEVELS_29 = ['Easy', 'Medium', 'Hard'] as const;
export type Difficulty29 = typeof LEVELS_29[number];

export function observe29(round: Round29) {
  return {
    phase: round.phase, seat: round.current, hand: round.players[round.current].hand,
    contract: round.contract, trump: visibleTrump(round, round.current), revealed: round.revealed,
    mayAsk: canAsk29(round), mayPair: canShowPair29(round), legal: legalCards29(round),
    trick: round.trick, history: round.history,
  };
}

export function choose29(view: ReturnType<typeof observe29>, level: Difficulty29, random = Math.random): Action29 {
  const suitPower = (suit: FlashCard['suit']) => view.hand.filter(card => card.suit === suit)
    .reduce((sum, card) => sum + 2 + (card.rank === 'J' ? 4 : card.rank === '9' ? 2 : 0), 0);
  const trumpChoice = [...SUITS_29].sort((a, b) => suitPower(b) - suitPower(a))[0];
  if (view.phase === 'bid') {
    const next = (view.contract?.bid ?? RULES_29.minBid - 1) + 1;
    const limit = 12 + Math.floor(suitPower(trumpChoice) / 2) +
      view.hand.filter(card => card.rank === 'J' || card.rank === '9').length;
    const willing = limit + (level === 'Easy' ? Math.floor(random() * 4) : level === 'Hard' ? -1 : 0);
    return next <= Math.min(RULES_29.maxBid, willing) ? { type: 'bid', value: next } : { type: 'pass' };
  }
  if (view.phase === 'trump') return { type: 'trump', suit: trumpChoice };
  if (view.phase !== 'play' || !view.legal.length) throw new Error('There is no move to play.');

  const team = teamOf(view.seat);
  if (view.mayPair && view.contract) {
    const bidding = team === teamOf(view.contract.bidder);
    if (bidding ? view.contract.target > RULES_29.minBid : view.contract.target < RULES_29.maxBid) return { type: 'pair' };
  }
  const trump = view.revealed ? view.trump : undefined;
  const winner = view.trick.length ? winningPlay(view.trick, trump) : undefined;
  const partnerAhead = winner && teamOf(winner.playerId) === team;
  const pot = view.trick.reduce((sum, item) => sum + cardPoints(item.card), 0);
  if (view.mayAsk && (!partnerAhead || view.history.length >= 6) &&
    (pot >= 2 || view.history.length >= 5 || (level === 'Easy' && random() < 0.3))) return { type: 'ask' };

  if (level === 'Easy' && random() < 0.45) {
    return { type: 'play', id: view.legal[Math.floor(random() * view.legal.length)].id };
  }
  const played = [...view.history.flatMap(trick => trick.cards), ...view.trick].map(item => item.card);
  const known = [...played, ...view.hand];
  const score = (card: FlashCard) => {
    const play = { playerId: view.seat, card };
    const ahead = winningPlay([...view.trick, play], trump) === play;
    const cost = cardStrength(card) + (card.suit === trump ? 3 : 0);
    const value = cardPoints(card);
    if (partnerAhead && !ahead) return (view.trick.length === 3 ? 30 : 12) + 3 * value - cost;
    if (!ahead) return -3 * value - cost;
    if (level === 'Hard' && !view.trick.length) {
      const suit = known.filter(item => item.suit === card.suit);
      const higher = suit.filter(item => cardStrength(item) > cardStrength(card)).length;
      const unseenHigher = 7 - cardStrength(card) - higher;
      return 2 * cardStrength(card) + suit.length + (unseenHigher === 0 ? 9 : -2 * unseenHigher);
    }
    return 16 + pot * 3 - (view.trick.length ? cost : -cost);
  };
  const choice = view.legal.reduce((best, card) => score(card) > score(best) ? card : best);
  return { type: 'play', id: choice.id };
}

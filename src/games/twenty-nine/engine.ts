import type { Source } from '../deckPrep';
import { createFlashDeck, shuffleFlashCards, type FlashCard } from '../flash/engine';
import type { PlayedTrickCard } from '../cardMotion';

export const RANKS_29 = ['7', '8', 'Q', 'K', '10', 'A', '9', 'J'] as const;
export const SUITS_29 = ['hearts', 'clubs', 'diamonds', 'spades'] as const;
export const RULES_29 = { id: 'nepali-twenty-nine-v1', minBid: 16, maxBid: 28, matchTarget: 6, pairAdjustment: 4 } as const;
export type Suit = FlashCard['suit'];
export type Team = 0 | 1;
export const teamOf = (seat: number): Team => seat % 2 === 0 ? 0 : 1;
export const teamName = (team: Team) => team === 0 ? 'Team 1' : 'Team 2';
export const cardStrength = (card: FlashCard) => RANKS_29.findIndex(rank => rank === card.rank);
export const cardPoints = (card: FlashCard) => card.rank === 'J' ? 3 : card.rank === '9' ? 2 : card.rank === 'A' || card.rank === '10' ? 1 : 0;

type Player = { id: number; name: string; hand: FlashCard[]; tricks: number };
type Contract = { bidder: number; bid: number; target: number };
type WonTrick = { cards: PlayedTrickCard[]; winner: number; points: number; trumpActive: boolean };
type DealResult = { change: number; matchWinner?: Team };
export type Round29 = {
  players: Player[];
  remaining: FlashCard[][];
  dealer: number;
  current: number;
  phase: 'bid' | 'trump' | 'play' | 'result';
  passes: number;
  contract?: Contract;
  lastCall?: { seat: number; bid?: number };
  trump?: Suit;
  revealed: boolean;
  askedBy?: number;
  pairBy?: number;
  trick: PlayedTrickCard[];
  history: WonTrick[];
  points: [number, number];
  scores: [number, number];
  result?: DealResult;
};

export type Action29 =
  | { type: 'bid'; value: number }
  | { type: 'pass' }
  | { type: 'trump'; suit: Suit }
  | { type: 'ask' }
  | { type: 'pair' }
  | { type: 'play'; id: string };

const nextSeat = (seat: number) => (seat + 1) % 4;

export const deck29 = () => createFlashDeck().filter(card => cardStrength(card) >= 0);

export function createRound29(names: string[], dealer: number, scores: [number, number] = [0, 0], random: Source<FlashCard> = Math.random): Round29 {
  if (names.length !== 4 || ![0, 1, 2, 3].includes(dealer)) throw new Error('29 needs four seats and a valid dealer.');
  const first = nextSeat(dealer);
  const deck = typeof random === 'function' ? shuffleFlashCards(deck29(), random) : random;
  const packets = Array.from({ length: 4 }, (_, seat) =>
    deck.filter((_, index) => (first + index) % 4 === seat));
  return {
    players: names.map((name, id) => ({ id, name, hand: packets[id].slice(0, 4), tricks: 0 })),
    remaining: packets.map(cards => cards.slice(4)), dealer, current: first, phase: 'bid', passes: 0,
    revealed: false, trick: [], history: [], points: [0, 0], scores: [...scores],
  };
}

export function winningPlay(trick: readonly PlayedTrickCard[], trump?: Suit) {
  const lead = trick[0].card.suit;
  function strength(card: FlashCard) {
    if (card.suit === trump) return 8 + cardStrength(card);
    return card.suit === lead ? cardStrength(card) : -1;
  }
  return trick.reduce((best, next) => strength(next.card) > strength(best.card) ? next : best);
}

export function visibleTrump(round: Round29, seat: number) {
  return round.revealed || round.contract?.bidder === seat ? round.trump : undefined;
}

export function legalCards29(round: Round29) {
  if (round.phase !== 'play') return [];
  const hand = round.players[round.current].hand;
  if (!round.trick.length) return hand;
  const lead = hand.filter(card => card.suit === round.trick[0].card.suit);
  if (lead.length) return lead;
  const forced = round.askedBy === round.current ? hand.filter(card => card.suit === round.trump) : [];
  return forced.length ? forced : hand;
}

export function canAsk29(round: Round29) {
  return round.phase === 'play' && !round.revealed && round.trick.length > 0 &&
    !round.players[round.current].hand.some(card => card.suit === round.trick[0].card.suit);
}

export function canShowPair29(round: Round29) {
  if (round.phase !== 'play' || !round.revealed || round.pairBy !== undefined) return false;
  const team = teamOf(round.current);
  const hand = round.players[round.current].hand;
  return round.history.some(trick => trick.trumpActive && teamOf(trick.winner) === team) &&
    ['K', 'Q'].every(rank => hand.some(card => card.suit === round.trump && card.rank === rank));
}

export function play29(round: Round29, action: Action29): Round29 {
  const { current, dealer, contract } = round;
  switch (action.type) {
    case 'bid': {
      const { value } = action;
      if (round.phase !== 'bid' || !Number.isInteger(value) || value < RULES_29.minBid ||
        value > RULES_29.maxBid || value <= (contract?.bid ?? 0)) throw new Error('Choose a higher legal bid.');
      return { ...round, contract: { bidder: current, bid: value, target: value }, current: nextSeat(current),
        passes: 0, lastCall: { seat: current, bid: value } };
    }
    case 'pass': {
      if (round.phase !== 'bid') throw new Error('The auction is closed.');
      const passes = round.passes + 1;
      const lastCall = { seat: current };
      if (passes < 3) return { ...round, passes, lastCall, current: nextSeat(current) };
      const winner = contract ?? { bidder: dealer, bid: RULES_29.minBid, target: RULES_29.minBid };
      return { ...round, passes, lastCall, contract: winner, current: winner.bidder, phase: 'trump' };
    }
    case 'trump':
      if (round.phase !== 'trump' || !SUITS_29.includes(action.suit)) throw new Error('Choose a trump suit after bidding.');
      return {
        ...round, trump: action.suit, phase: 'play', current: nextSeat(dealer), remaining: [],
        players: round.players.map(player => ({ ...player, hand: [...player.hand, ...round.remaining[player.id]] })),
      };
    case 'ask':
      if (!canAsk29(round)) throw new Error('You can only ask when you cannot follow suit.');
      return { ...round, revealed: true, askedBy: current };
    case 'pair': {
      if (!contract || !canShowPair29(round)) throw new Error('You cannot show the trump pair this turn.');
      const change = teamOf(current) === teamOf(contract.bidder) ? -RULES_29.pairAdjustment : RULES_29.pairAdjustment;
      const target = Math.max(RULES_29.minBid, Math.min(RULES_29.maxBid, contract.target + change));
      return { ...round, pairBy: current, contract: { ...contract, target } };
    }
    case 'play': {
      const card = legalCards29(round).find(item => item.id === action.id);
      if (!card || !contract) throw new Error('Choose a legal card from your hand.');
      const trick = [...round.trick, { playerId: current, card }];
      const players = round.players.map(player => player.id === current
        ? { ...player, hand: player.hand.filter(item => item.id !== card.id) } : player);
      const played = { ...round, players, askedBy: undefined };
      if (trick.length < 4) return { ...played, trick, current: nextSeat(current) };

      const { playerId: winner } = winningPlay(trick, round.revealed ? round.trump : undefined);
      players[winner] = { ...players[winner], tricks: players[winner].tricks + 1 };
      const won = trick.reduce((sum, item) => sum + cardPoints(item.card), 0);
      const points: [number, number] = [...round.points];
      points[teamOf(winner)] += won;
      const history = [...round.history, { cards: trick, winner, points: won, trumpActive: round.revealed }];
      const complete = { ...played, trick: [], points, history, current: winner };
      if (history.length < 8) return complete;

      const team = teamOf(contract.bidder);
      const change = round.revealed ? points[team] >= contract.target ? 1 : -1 : 0;
      const scores: [number, number] = [...round.scores];
      scores[team] += change;
      const matchWinner = scores[team] >= RULES_29.matchTarget ? team
        : scores[team] <= -RULES_29.matchTarget ? teamOf(team + 1) : undefined;
      return { ...complete, phase: 'result', scores, result: { change, matchWinner } };
    }
  }
}

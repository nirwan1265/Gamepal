import type { Source } from '../deckPrep';
import { compareFlashHands, createFlashDeck, rankFlashHand, shuffleFlashCards, type FlashCard, type FlashSequenceRule } from '../flash/engine';

export type KittiGroups = [FlashCard[], FlashCard[], FlashCard[]];
export type KittiResolution = {
  roundWinners: Array<number | undefined>;
  winnerId?: number;
  isKitti: boolean;
  isSalami: boolean;
};

export const kittiGroupNames = ['A', 'B', 'C'] as const;

export function dealKitti(playerCount: number, random: Source<FlashCard> = Math.random, firstSeat = 0): FlashCard[][] {
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 5) {
    throw new Error('Kitti supports between 2 and 5 players.');
  }
  const deck = typeof random === 'function' ? shuffleFlashCards(createFlashDeck(), random) : random;
  return Array.from({ length: playerCount }, (_, playerIndex) =>
    Array.from({ length: 9 }, (_, cardIndex) =>
      deck[(playerIndex - firstSeat + playerCount) % playerCount + cardIndex * playerCount]),
  );
}

export function kittiShowingOrder(readySeats: number[], firstSeat: number): number[] {
  const ascending = [...readySeats].sort((a, b) => a - b);
  return [...ascending.filter(seat => seat >= firstSeat), ...ascending.filter(seat => seat < firstSeat)];
}

export function validateKittiGroups(groups: FlashCard[][], sequenceRule: FlashSequenceRule): { valid: true } | { valid: false; reason: string } {
  if (groups.length !== 3 || groups.some((group) => group.length !== 3)) return { valid: false, reason: 'Split all nine cards into exactly three groups of three.' };
  if (compareFlashHands(groups[0], groups[1], sequenceRule) < 0 || compareFlashHands(groups[1], groups[2], sequenceRule) < 0) {
    return { valid: false, reason: 'Kitti groups must be strongest first, then middle, then weakest.' };
  }
  return { valid: true };
}

export function resolveKitti(players: Array<{ id: number; groups: KittiGroups }>, sequenceRule: FlashSequenceRule): KittiResolution {
  const roundWinners = [0, 1, 2].map((groupIndex) => findRoundWinner(players, groupIndex, sequenceRule));
  const firstPairWinner = roundWinners[0] !== undefined && roundWinners[0] === roundWinners[1] ? roundWinners[0] : undefined;
  const secondPairWinner = roundWinners[1] !== undefined && roundWinners[1] === roundWinners[2] ? roundWinners[1] : undefined;
  const winnerId = firstPairWinner ?? secondPairWinner;
  return {
    roundWinners,
    winnerId,
    isKitti: winnerId === undefined,
    isSalami: winnerId !== undefined && roundWinners.every((id) => id === winnerId),
  };
}

export function describeKittiGroup(group: FlashCard[], sequenceRule: FlashSequenceRule): string {
  return rankFlashHand(group, sequenceRule).category;
}

export function splitCarriedPot(ledgers: number[], pot: number): number[] {
  if (!ledgers.length) return [];
  const share = pot / ledgers.length;
  return ledgers.map((value) => value + share);
}

function findRoundWinner(players: Array<{ id: number; groups: KittiGroups }>, groupIndex: number, sequenceRule: FlashSequenceRule): number | undefined {
  let leaders: typeof players = [];
  for (const player of players) {
    if (!leaders.length) {
      leaders = [player];
      continue;
    }
    const comparison = compareFlashHands(player.groups[groupIndex], leaders[0].groups[groupIndex], sequenceRule);
    if (comparison > 0) leaders = [player];
    else if (comparison === 0) leaders.push(player);
  }
  return leaders.length === 1 ? leaders[0].id : undefined;
}

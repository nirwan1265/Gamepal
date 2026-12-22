import { collect } from './deckPrep';
import { callBreakTrickWinner } from './callbreak/engine';
import type { Round as CallBreak } from './callbreak/table';
import type { Round as Marriage } from './marriage/engine';
import type { Round29 } from './twenty-nine/engine';
import type { Game as Joker } from './joker/table';
import type { Table as DrawPairs } from './drawpairs/engine';
import type { Table as InBetween } from './inbetween/engine';
import type { FlashCard } from './flash/engine';

type Seat = { name: string; hand: FlashCard[] };
const names = (seats: { name: string }[]) => seats.map(p => p.name);

export function marriagePickup(g: Marriage) {
  // The Tiplu is already in the stock. Dealt IDs and settlement rows are references only.
  return collect(g.players.map(p => [...p.hand, ...p.openingGroups.flatMap(group => group.cards),
    ...p.finalGroups.flatMap(group => group.cards), ...(p.dublis ?? []).flat()]),
    g.winnerId ?? 0, names(g.players), [...g.stock, ...g.discardPile]);
}

export function callBreakPickup(g: CallBreak) {
  const points = g.result!.points;
  const piles = g.players.map(() => [] as FlashCard[]);
  for (const trick of g.history) piles[callBreakTrickWinner(trick)].push(...trick.map(play => play.card));
  return collect(piles, points.indexOf(Math.max(...points)), names(g.players));
}

export function pickup29(g: Round29) {
  const bidder = g.contract!.bidder;
  const first = g.result?.change === -1 ? (bidder + 1) % 4 : bidder;
  const piles = g.players.map(() => [] as FlashCard[]);
  for (const trick of g.history) piles[trick.winner].push(...trick.cards.map(play => play.card));
  return collect(piles, first, names(g.players));
}

export function jokerPickup(g: Joker) {
  return collect(g.players.map(p => [
    ...g.discardPile.filter(pair => pair.seat === p.id).flatMap(pair => pair.cards), ...p.hand,
  ]), (g.loserId! + 1) % 4, names(g.players));
}

export function pairsPickup(g: DrawPairs, label: (id: number) => string) {
  return collect(g.hands, g.winner ?? 0, g.hands.map((_, id) => label(id)),
    [...g.stock].reverse().concat(g.pile, g.indicator ? [g.indicator] : []));
}

export function betweenPickup(g: InBetween) {
  return collect(g.posts, g.ledger.indexOf(Math.max(...g.ledger)), g.names,
    [...g.stock, ...(g.played ?? [])]);
}

export function flashPickup(players: Seat[], first: number, stock: FlashCard[]) {
  return collect(players.map(p => p.hand), first, names(players), stock);
}

export function kittiPickup(players: (Seat & { groups: FlashCard[][]; draft: { cards: FlashCard[] }[] })[],
  first: number, stock: FlashCard[]) {
  return collect(players.map(p => [...p.hand, ...p.groups.flat(), ...p.draft.flatMap(group => group.cards)]),
    first, names(players), stock);
}

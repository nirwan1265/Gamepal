// Gamepal table procedure v1. Index zero is the next card off the top.
export const procedure = { id: 'gamepal-deck-prep-v1', min: 4, max: 7 } as const;
export const shuffles = ['Riffle', 'Overhand', 'Hindu', 'Wash', 'Faro', 'Strip', 'Pile', 'Mongean'] as const;
export const cuts = ['Straight', 'Triple', 'Running', 'Charlier', 'Revolution', 'Scissor'] as const;
export type Move = typeof shuffles[number] | typeof cuts[number];
export type Packet<T> = { label: string; seat?: number; cards: T[] };
export type Source<T> = (() => number) | readonly T[];

export function validPlan(plan: readonly Move[]) {
  return plan.length >= procedure.min && plan.length <= procedure.max &&
    plan.some(m => shuffles.some(s => s === m)) && plan.some(m => cuts.some(c => c === m));
}

export function automatic(random = Math.random): Move[] {
  const pick = <T,>(options: readonly T[]) => options[Math.floor(random() * options.length)];
  return ['Wash', pick(['Hindu', 'Overhand', 'Strip'] as const), 'Riffle', pick(shuffles), 'Riffle', pick(cuts)];
}

export function applyMove<T>(cards: readonly T[], move: Move, random = Math.random): T[] {
  const n = cards.length;
  const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const split = () => int(Math.floor(n * 0.36), Math.ceil(n * 0.64));
  switch (move) {
    case 'Wash': {
      const mixed = [...cards];
      for (let i = n - 1; i > 0; i--) {
        const j = int(0, i);
        [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
      }
      return mixed;
    }
    case 'Faro':
    case 'Riffle': {
      const exact = move === 'Faro';
      const middle = exact ? Math.ceil(n / 2) : split();
      const out: T[] = [];
      let a = 0, b = middle;
      while (a < middle || b < n) {
        const left = exact ? out.length % 2 === 0 : random() < (middle - a) / (n - out.length);
        out.push(cards[left ? a++ : b++]);
      }
      return out;
    }
    case 'Pile': {
      const piles = Array.from({ length: int(4, 7) }, () => [] as T[]);
      cards.forEach((card, i) => piles[i % piles.length].unshift(card));
      return piles.flat();
    }
    case 'Mongean': {
      const pile: T[] = [];
      cards.forEach((card, i) => i % 2 ? pile.unshift(card) : pile.push(card));
      return pile;
    }
    case 'Hindu':
    case 'Overhand':
    case 'Strip':
    case 'Running': {
      const packets: T[][] = [];
      const [low, high] = { Hindu: [3, 10], Overhand: [1, 6], Strip: [2, 4], Running: [6, 14] }[move];
      for (let i = 0; i < n;) {
        const end = i + int(low, high);
        packets.unshift(cards.slice(i, end));
        i = end;
      }
      return packets.flat();
    }
    case 'Triple': {
      const i = int(Math.floor(n / 5), Math.floor(n * 0.4));
      const j = n - int(Math.floor(n / 5), Math.floor(n * 0.4));
      return [...cards.slice(j), ...cards.slice(i, j), ...cards.slice(0, i)];
    }
    default: {
      // One-handed variants differ in motion but exchange the same two packets.
      const i = split();
      return [...cards.slice(i), ...cards.slice(0, i)];
    }
  }
}

export function prepareDeck<T>(cards: readonly T[], plan: readonly Move[], random = Math.random) {
  if (!validPlan(plan)) throw Error('Choose 4–7 moves with at least one shuffle and one cut.');
  return plan.reduce<T[]>((deck, move) => applyMove(deck, move, random), [...cards]);
}

// Keep card identity and each packet's internal order. Only the seat order rotates.
export function collect<T>(hands: T[][], first: number, names: string[], table: T[] = []): Packet<T>[] {
  const packets: Packet<T>[] = table.length ? [{ label: 'Table', cards: table }] : [];
  for (let i = 0; i < hands.length; i++) {
    const seat = (first + i) % hands.length;
    if (hands[seat].length) packets.push({ seat, label: names[seat], cards: hands[seat] });
  }
  return packets;
}

export function stack<T extends { id: string }>(previous: T[], packets: Packet<T>[]) {
  const cards = packets.flatMap(p => p.cards);
  const ids = new Set(previous.map(c => c.id));
  if (cards.length !== previous.length || !cards.every(c => ids.delete(c.id)) || ids.size)
    throw Error('The collected pack is incomplete or has duplicate cards.');
  return cards;
}

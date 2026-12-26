import { slots, type GameId } from './floor';

export const rules = {
  id: 'soltini-arcade-v1',
  start: 500,
  stakes: [5, 10, 25, 50],
  returns: [0, 2, 3, 4, 5, 7, 10, 16, 30],
} as const;
export const instructions: Record<GameId, string> = {
  blackjack: 'Hit or stand. Beat the dealer without passing 21. Dealer stands on all 17s. Wins return 2×.',
  baccarat:
    'Choose the hand nearest 9 or a tie. Both draw once on 5 or less. Last digit counts. Returns 2× or 8× on a tie. Ties push hand bets.',
  three:
    'After three cards, fold or match your stake to play. Straight beats flush. Higher hand returns 2× the combined stake.',
  stud: 'See five cards and one dealer card. Fold or match to play. High poker hand returns 2× the combined stake.',
  ultimate:
    'Raise 3× before the flop, 2× on the flop or 1× at the river. Check to wait. Last check goes to showdown. Best five wins 2× the combined stake.',
  holdem: 'Two private cards each. Check or raise after the flop. Best five of seven wins 2× the total stake.',
  pai: 'Pick two cards for the low hand. The other five must rank at least as high. Beat both dealer hands for 2×. Dealer takes tied hands. Split results push.',
  video:
    'Hold any cards and draw once. From a pair to a straight flush, returns are 2, 3, 4, 5, 7, 10, 16 and 30×.',
  roulette: 'Red, black, odd or even return 2×. A single number returns 36×. Zero wins only on a straight pick.',
  wheel:
    'Pick a multiplier. The wheel has 24 slices. 1, 2, 5, 10, 20 and 40 appear 12, 6, 3, 1, 1 and 1 times. Win the multiple plus your stake.',
  craps:
    'Pass line. Open with 7 or 11 to win, 2, 3 or 12 to lose. Otherwise repeat your point before a 7. Wins return 2×.',
  sic: 'Three dice. Small is 4–10 and big is 11–17. Triples beat both. Returns 2× on size or 30× on any triple.',
  keno: 'Pick five numbers. Twenty of 80 are drawn. Match 3, 4 or 5 for a return of 4, 20 or 100×.',
  slot: 'Match from the left. Each line pays the longest run only.',
};
export const rank = (c: number) => (c % 13) + 2;
export const cardName = (c: number) =>
  ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'][c % 13] +
  ['♠', '♥', '♦', '♣'][Math.floor(c / 13)];
export function twentyOne(cards: number[]) {
  let total = cards.reduce((sum, c) => sum + Math.min(10, rank(c) === 14 ? 1 : rank(c)), 0);
  return total <= 11 && cards.some((c) => rank(c) === 14) ? total + 10 : total;
}
function nine(cards: number[]) {
  return cards.reduce((n, c) => n + (rank(c) === 14 ? 1 : rank(c) < 10 ? rank(c) : 0), 0) % 10;
}
export const pokerNames = [
  'High card',
  'Pair',
  'Two pair',
  'Three of a kind',
  'Straight',
  'Flush',
  'Full house',
  'Four of a kind',
  'Straight flush',
];
export function poker(cards: number[]) {
  const ranks = cards.map(rank);
  const count = (v: number) => ranks.filter((r) => r === v).length;
  const list = Array.from(new Set(ranks)).sort((a, b) => count(b) - count(a) || b - a);
  const n = cards.length;
  const flush = n > 2 && cards.every((c) => Math.floor(c / 13) === Math.floor(cards[0] / 13));
  const aceLow = list[0] === 14 && list[1] === n && list[n - 1] === 2;
  const straight = n > 2 && list.length === n && (aceLow || list[0] - list[n - 1] === n - 1);
  if (straight && aceLow) list.push(list.shift()!);
  const first = count(list[0]),
    second = count(list[1]);
  const type =
    flush && straight
      ? 8
      : first === 4
        ? 7
        : first === 3 && second === 2
          ? 6
          : flush
            ? 5
            : straight
              ? 4
              : first === 3
                ? 3
                : first === 2
                  ? second === 2
                    ? 2
                    : 1
                  : 0;
  const value = n === 3 ? [0, 1, 2, 5, 4, 3, 6, 7, 8][type] : type;
  let score = value;
  for (let i = 0; i < 5; i++) score = score * 15 + (list[i] ?? 0);
  return { score, type, name: pokerNames[type] };
}
function splits(cards: number[]) {
  const pairs = [];
  for (let a = 0; a < 6; a++)
    for (let b = a + 1; b < 7; b++) {
      const low = [cards[a], cards[b]],
        high = cards.filter((c) => !low.includes(c));
      pairs.push({ low, high, small: poker(low), big: poker(high) });
    }
  return pairs;
}
function best(cards: number[]) {
  return cards.length === 7
    ? splits(cards)
        .map((s) => s.big)
        .sort((a, b) => b.score - a.score)[0]
    : poker(cards);
}
export const reds = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
export const wheel = [1, 2, 1, 5, 1, 2, 1, 10, 1, 2, 1, 5, 1, 2, 1, 20, 1, 2, 1, 5, 1, 2, 1, 40];
export const options: Partial<Record<GameId, string[]>> = {
  roulette: ['Red', 'Black', 'Odd', 'Even', ...Array.from({ length: 37 }, (_, i) => String(i))],
  wheel: ['1', '2', '5', '10', '20', '40'],
  sic: ['Small', 'Big', 'Triple'],
  baccarat: ['Player', 'Banker', 'Tie'],
};
export type Round = {
  id: GameId;
  bank: number;
  chips: number;
  stake: number;
  wager: number;
  choice: string;
  selected: number[];
  phase: 'ready' | 'turn' | 'done';
  deck: number[];
  hand: number[];
  dealer: number[];
  board: number[];
  numbers: number[];
  message: string;
  point: number;
  net: number;
};
export function initial(id: GameId, chips: number, bank = 0): Round {
  return {
    id,
    bank,
    chips,
    stake: 5,
    wager: 0,
    phase: 'ready',
    choice: options[id]?.[0] ?? '',
    selected: [],
    deck: [],
    hand: [],
    dealer: [],
    board: [],
    numbers: [],
    point: 0,
    net: 0,
    message: '',
  };
}
export function shuffled(size: number, rng: () => number) {
  const deck = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export const verbs: Partial<Record<GameId, string[]>> = {
  blackjack: ['Hit', 'Stand'],
  craps: ['Roll again'],
  three: ['Call', 'Fold'],
  stud: ['Call', 'Fold'],
  holdem: ['Check', 'Raise'],
  ultimate: ['Check', 'Raise'],
  video: ['Draw'],
  pai: ['Compare'],
};
export const starting = (id: GameId) =>
  id === 'slot' || id === 'roulette' || id === 'wheel'
    ? 'Spin'
    : id === 'craps' || id === 'sic'
      ? 'Roll'
      : id === 'keno'
        ? 'Draw'
        : 'Deal';
export function canStart(s: Round) {
  return (
    s.phase !== 'turn' &&
    s.chips >= s.stake * (['three', 'stud'].includes(s.id) ? 2 : 1) &&
    (s.id !== 'keno' || s.selected.length === 5)
  );
}
export const lineReturns = [0, 0, 2, 8, 25, 75] as const;
function matchLength(line: number[], wild: boolean) {
  const target = wild ? (line.find((n) => n !== 0) ?? 0) : line[0];
  const stop = line.findIndex((n) => n !== target && !(wild && n === 0));
  return stop === -1 ? line.length : stop;
}
export function linePay(line: number[], wild: boolean) {
  return lineReturns[matchLength(line, wild)];
}
// One entry per visible row. The cabinet highlights exactly the symbols paid by the house.
export function winningRuns({ bank, numbers }: Pick<Round, 'bank' | 'numbers'>) {
  const { width, lines, icons } = slots[bank];
  return [0, 1, 2].map((row) => {
    if (lines === 1 && row !== 1) return 0;
    const count = matchLength(numbers.slice(width * row, width * (row + 1)), icons[0] === 'wild');
    return lineReturns[count] ? count : 0;
  });
}
export const raiseBy = (s: Round) =>
  s.stake * (s.id === 'ultimate' ? (s.board.length === 0 ? 3 : s.board.length === 3 ? 2 : 1) : 1);
export function play(state: Round, action: string, rng: () => number): Round {
  const { id, bank, choice, stake, selected } = state;
  const first = state.phase !== 'turn';
  if (first ? !canStart(state) || action !== starting(id) : !verbs[id]?.includes(action)) return state;
  const extra = action === 'Raise' || action === 'Call' ? raiseBy(state) : 0;
  if (extra > state.chips) return state;
  const s: Round = first
    ? {
        ...initial(id, state.chips - stake, bank),
        phase: 'turn',
        selected: id === 'keno' ? selected : [],
        choice,
        stake,
        wager: stake,
      }
    : {
        ...state,
        deck: [...state.deck],
        hand: [...state.hand],
        dealer: [...state.dealer],
        chips: state.chips - extra,
        wager: state.wager + extra,
        message: '',
      };
  const done = (multiple: number, message: string): Round => ({
    ...s,
    phase: 'done',
    message,
    net: s.wager * (multiple - 1),
    chips: s.chips + s.wager * multiple,
  });
  const pick = (n: number) => Math.floor(rng() * n);
  const dice = (n: number) => Array.from({ length: n }, () => pick(6) + 1);
  if (id === 'slot') {
    const { width, icons } = slots[bank];
    s.numbers = Array.from({ length: 3 * width }, () => pick(icons.length));
    const values = winningRuns(s).map((n) => lineReturns[n]);
    const total = values.reduce<number>((a, b) => a + b, 0);
    return done(
      total,
      total ? values.filter(Boolean).length + ' winning line(s) · ' + total + '×' : 'No matching line',
    );
  }
  if (id === 'roulette' || id === 'wheel') {
    const n = id === 'wheel' ? wheel[pick(24)] : pick(37);
    s.numbers = [n];
    if (id === 'wheel') return done(Number(choice) === n ? 1 + n : 0, 'Big Six · ' + n);
    const color = n === 0 ? 'Green' : reds.includes(n) ? 'Red' : 'Black';
    const win = n > 0 && (choice === color || choice === (n % 2 ? 'Odd' : 'Even'));
    return done(win ? 2 : String(n) === choice ? 36 : 0, color + ' ' + n);
  }
  if (id === 'keno') {
    s.numbers = shuffled(80, rng)
      .slice(0, 20)
      .map((i) => i + 1);
    const hits = selected.filter((n) => s.numbers.includes(n)).length;
    return done([0, 0, 0, 4, 20, 100][hits], hits + ' of 5 matched');
  }
  if (id === 'craps' || id === 'sic') {
    s.numbers = dice(id === 'sic' ? 3 : 2);
    const total = s.numbers.reduce((a, b) => a + b, 0);
    if (id === 'sic') {
      const result = new Set(s.numbers).size === 1 ? 'Triple' : total < 11 ? 'Small' : 'Big';
      return done(choice === result ? (result === 'Triple' ? 30 : 2) : 0, result + ' · ' + total);
    }
    if (s.point ? total === s.point : [7, 11].includes(total)) return done(2, 'Pass · ' + total);
    if (s.point ? total === 7 : [2, 3, 12].includes(total)) return done(0, 'Out · ' + total);
    s.point = s.point || total;
    s.message = 'Rolled ' + total + ' · Make ' + s.point + ' before 7';
    return s;
  }
  const take = (n: number) => s.deck.splice(0, n);
  if (first) {
    s.deck = shuffled(52, rng);
    const n = id === 'three' ? 3 : id === 'pai' ? 7 : id === 'stud' || id === 'video' ? 5 : 2;
    s.hand = take(n);
    if (id !== 'video') s.dealer = take(n);
    if (id === 'holdem') s.board = take(3);
    if (id === 'baccarat') {
      for (const hand of [s.hand, s.dealer]) if (nine(hand) <= 5) hand.push(...take(1));
      const a = nine(s.hand),
        b = nine(s.dealer),
        side = a === b ? 'Tie' : a > b ? 'Player' : 'Banker';
      return done(choice === side ? (side === 'Tie' ? 8 : 2) : a === b ? 1 : 0, side + ' · ' + a + ' to ' + b);
    }
    if (id !== 'blackjack') return s;
  }
  if (id === 'blackjack') {
    if (action === 'Hit') s.hand.push(...take(1));
    const a = twentyOne(s.hand);
    if (a > 21) return done(0, 'Bust · ' + a);
    if (action !== 'Stand' && a < 21 && !(first && twentyOne(s.dealer) === 21)) return s;
    while (twentyOne(s.dealer) < 17) s.dealer.push(...take(1));
    const b = twentyOne(s.dealer);
    return done(b > 21 || a > b ? 2 : a === b ? 1 : 0, 'You ' + a + ' · Dealer ' + b);
  }
  if (id === 'video') {
    s.hand = s.hand.map((c) => (selected.includes(c) ? c : take(1)[0]));
    const hand = poker(s.hand);
    return done(rules.returns[hand.type], hand.name);
  }
  if (id === 'pai') {
    const yours = splits(s.hand).find((p) => p.low.every((c) => selected.includes(c)));
    if (selected.length !== 2 || !yours || yours.small.score > yours.big.score)
      return { ...s, message: 'Choose a weaker two-card hand' };
    const dealer = splits(s.dealer)
      .filter((p) => p.big.score >= p.small.score)
      .sort((a, b) => b.big.score - a.big.score)[0];
    s.dealer = [...dealer.low, ...dealer.high];
    s.hand = [...yours.low, ...yours.high];
    const wins = Number(yours.small.score > dealer.small.score) + Number(yours.big.score > dealer.big.score);
    return done(wins, wins + ' of 2 won · Low hands first');
  }
  if (action === 'Fold') return done(0, 'Folded');
  if (id === 'ultimate' && action === 'Check' && s.board.length < 5) {
    s.board = [...s.board, ...take(s.board.length ? 2 : 3)];
    return s;
  }
  if (id === 'holdem' || id === 'ultimate') s.board = [...s.board, ...take(5 - s.board.length)];
  const a = best([...s.hand, ...s.board]),
    b = best([...s.dealer, ...s.board]);
  return done(1 + Math.sign(a.score - b.score), a.name + ' vs ' + b.name);
}

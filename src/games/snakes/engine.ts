export const FINISHES = [100, 250, 500, 1000] as const;
export const LEVELS = ['easy', 'medium', 'hard'] as const;
export type Finish = typeof FINISHES[number];
export type Level = typeof LEVELS[number];
export type Jump = { from: number; to: number };
export type Board = { finish: Finish; level: Level; jumps: Jump[] };
export type Game = {
  board: Board;
  names: string[];
  positions: number[];
  current: number;
  headStep: number;
  exact: boolean;
  message: string;
  winner?: number;
  die?: number;
  lastPlayer?: number;
};
export type Turn = {
  next: Game;
  bites: { seat: number; from: number; snake: Jump }[];
  start: number;
  landing: number;
  jump?: Jump;
};

const HEAD_OFFSETS = [0, -1, 0, 1];

export function nextHeadStep(step: number): number {
  return (step + 1) % HEAD_OFFSETS.length;
}

export function snakeHead(jump: Jump, step: number): number {
  return jump.from + HEAD_OFFSETS[step];
}

export function generateBoard(finish: Finish, level: Level = 'medium', random = Math.random): Board {
  if (!FINISHES.includes(finish)) throw new Error('Choose 100, 250, 500, or 1000.');
  const sections = Math.floor(finish / 24);
  const total = sections * 2;
  const easyLadders = Math.round(total * 0.75);
  const ladderCount = { easy: easyLadders, medium: sections, hard: total - easyLadders }[level];
  const kinds = Array.from({ length: total }, (_, i) => i < ladderCount);
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }

  const jumps: Jump[] = [];
  // Pick two connections in each section of at least 24 squares. A Hard
  // snake reserves three consecutive head squares and a separate tail.
  for (let section = 0; section < sections; section++) {
    const first = 2 + Math.floor(section * (finish - 2) / sections);
    const last = 1 + Math.floor((section + 1) * (finish - 2) / sections);
    const reserved = new Set<number>();
    let firstPatrolHead: number | undefined;
    for (const ladder of kinds.slice(section * 2, section * 2 + 2)) {
      const patrol = level === 'hard' && !ladder;
      const choices: [number, number][] = [];
      for (let bottom = first; bottom <= last - 10; bottom++) {
        if (reserved.has(bottom)) continue;
        for (let top = bottom + 10; top <= last; top++) {
          if (reserved.has(top)) continue;
          if (patrol && (top === last || reserved.has(top - 1) || reserved.has(top + 1))) continue;
          // Leave at least two safe squares between patrols so they cannot
          // form a six-square barrier for a seat between its turns.
          if (patrol && firstPatrolHead !== undefined && Math.abs(top - firstPatrolHead) < 5) continue;
          choices.push([bottom, top]);
        }
      }
      const [bottom, top] = choices[Math.floor(random() * choices.length)];
      reserved.add(bottom);
      reserved.add(top);
      if (patrol) {
        firstPatrolHead = top;
        reserved.add(top - 1);
        reserved.add(top + 1);
      }
      jumps.push(ladder ? { from: bottom, to: top } : { from: top, to: bottom });
    }
  }
  return { finish, level, jumps };
}

export function createGame(names: string[], board: Board, exact = true): Game {
  if (names.length < 2 || names.length > 4) throw new Error('Choose 2–4 players.');
  return {
    board,
    names: names.map((name, i) => name.trim() || `Player ${i + 1}`),
    positions: names.map(() => 0),
    current: 0,
    headStep: 0,
    exact,
    message: 'Everyone starts before square 1. Player 1 rolls first.',
  };
}

export function takeTurn(game: Game, die: number): Game {
  return resolveTurn(game, die).next;
}

export function resolveTurn(game: Game, die: number): Turn {
  if (game.winner !== undefined || !Number.isInteger(die) || die < 1 || die > 6) {
    throw new Error('Invalid roll or completed game.');
  }

  const { board, current: player } = game;
  const positions = [...game.positions];
  const hard = board.level === 'hard';
  const headStep = hard ? nextHeadStep(game.headStep) : game.headStep;
  const messages: string[] = [];
  const bites: Turn['bites'] = [];

  if (hard) {
    const biteAt = new Map<number, Jump>();
    for (const jump of board.jumps) {
      if (jump.from < jump.to) continue;
      biteAt.set(snakeHead(jump, game.headStep), jump);
      biteAt.set(snakeHead(jump, headStep), jump);
    }
    positions.forEach((square, seat) => {
      const snake = biteAt.get(square);
      if (!snake) return;
      bites.push({ seat, from: square, snake });
      positions[seat] = snake.to;
      messages.push(`${game.names[seat]} got bitten: ${square} → ${snake.to}.`);
    });
  }

  const start = positions[player];
  const rolled = start + die;
  const overshot = game.exact && rolled > board.finish;
  const landing = overshot ? start : Math.min(rolled, board.finish);
  const jump = overshot ? undefined : board.jumps.find(j => {
    const from = hard && j.from > j.to ? snakeHead(j, headStep) : j.from;
    return from === landing;
  });
  const destination = jump ? jump.to : landing;
  const move = overshot ? `Needs an exact roll. Stays at ${start}.`
    : jump ? `${jump.to > landing ? 'Ladder' : 'Snake bite'}: ${landing} → ${destination}.`
    : `${start} → ${destination}.`;
  const won = destination === board.finish;
  positions[player] = destination;
  messages.push(`${game.names[player]} rolled ${die}. ${move}`);
  if (won) messages.push('Winner!');

  return {
    bites,
    start,
    landing,
    jump,
    next: {
      ...game,
      positions,
      headStep,
      die,
      lastPlayer: player,
      winner: won ? player : undefined,
      current: won ? player : (player + 1) % game.names.length,
      message: messages.join(' '),
    },
  };
}

export function cellPosition(square: number, finish: number): [number, number] {
  const row = Math.floor((square - 1) / 10);
  const offset = (square - 1) % 10;
  return [row % 2 === 0 ? offset : 9 - offset, finish / 10 - 1 - row];
}

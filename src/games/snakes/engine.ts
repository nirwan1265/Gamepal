import { layouts } from './layouts';

export const FINISHES = [100, 250, 500] as const;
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

export function boardFor(finish: Finish, level: Level): Board {
  return { finish, level, jumps: layouts[finish][level].map(([from, to]) => ({ from, to })) };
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

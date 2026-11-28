import { connected, jumpMiddle, pointName } from './board';
import { BAGHCHAL_RULES } from './rules';

export type Side = 'goats' | 'tigers';
export type Piece = Side | null;
export type Move = { from: number | null; to: number };
export type Result = { winner: Side | 'draw'; reason: string };
export type Baghchal = {
  board: Piece[];
  turn: Side;
  placed: number;
  captured: number;
  ply: number;
  repetitions: Record<string, number>;
  result?: Result;
  lastMove?: Move & { side: Side; capturedAt?: number };
  message: string;
};

export function createBaghchal(): Baghchal {
  const board: Piece[] = Array(25).fill(null);
  for (const i of [0, 4, 20, 24]) board[i] = 'tigers';
  return { board, turn: 'goats', placed: 0, captured: 0, ply: 0, repetitions: {}, message: 'Goats start. Place your first goat on an empty point.' };
}

export function pieceMoves(board: Piece[], from: number): Move[] {
  const piece = board[from];
  if (!piece) return [];
  return board.flatMap((occupant, to) => {
    if (occupant) return [];
    if (connected(from, to)) return [{ from, to }];
    const middle = jumpMiddle(from, to);
    return piece === 'tigers' && middle !== undefined && board[middle] === 'goats' ? [{ from, to }] : [];
  });
}

export function legalMoves(game: Baghchal): Move[] {
  if (game.result) return [];
  if (game.turn === 'goats' && game.placed < BAGHCHAL_RULES.goats) {
    return game.board.flatMap((piece, to) => piece ? [] : [{ from: null, to }]);
  }
  return game.board.flatMap((piece, from) => piece === game.turn ? pieceMoves(game.board, from) : []);
}

export function trappedTigers(game: Baghchal): number {
  return game.board.filter((piece, from) => piece === 'tigers' && pieceMoves(game.board, from).length === 0).length;
}

export function positionKey(game: Baghchal) {
  return `${game.turn}:${game.board.map(p => p === 'tigers' ? 'T' : p === 'goats' ? 'G' : '.').join('')}`;
}

export function play(game: Baghchal, move: Move): Baghchal {
  if (!legalMoves(game).some(m => m.from === move.from && m.to === move.to)) {
    throw new Error(game.result ? 'This game is finished.' : 'Choose a highlighted legal destination.');
  }
  const board = [...game.board];
  let capturedAt: number | undefined;
  if (move.from === null) board[move.to] = 'goats';
  else {
    if (game.turn === 'tigers') capturedAt = jumpMiddle(move.from, move.to);
    if (capturedAt !== undefined) board[capturedAt] = null;
    board[move.to] = board[move.from];
    board[move.from] = null;
  }
  const placed = game.placed + (move.from === null ? 1 : 0);
  const captured = game.captured + (capturedAt !== undefined ? 1 : 0);
  const next: Baghchal = {
    ...game, board, placed, captured, ply: game.ply + 1,
    turn: game.turn === 'goats' ? 'tigers' : 'goats',
    repetitions: { ...game.repetitions },
    lastMove: { ...move, side: game.turn, capturedAt },
    message: move.from === null ? `Goat placed at ${pointName(move.to)}. ${BAGHCHAL_RULES.goats - placed} still to place.` :
      `${game.turn === 'tigers' ? 'Tiger' : 'Goat'} ${pointName(move.from)} → ${pointName(move.to)}.${capturedAt !== undefined ? ` Goat at ${pointName(capturedAt)} captured (${captured}/5).` : ''}`,
  };
  if (game.placed < BAGHCHAL_RULES.goats && placed === BAGHCHAL_RULES.goats) {
    next.message = 'All twenty goats have been placed. Tigers move now; on the next goat turn, choose a goat to move.';
  }
  if (captured >= BAGHCHAL_RULES.captureTarget) {
    next.result = { winner: 'tigers', reason: 'Five goats captured.' };
  } else if (legalMoves(next).length === 0) {
    next.result = next.turn === 'tigers' ? { winner: 'goats', reason: 'All four tigers are trapped.' } :
      { winner: 'tigers', reason: 'The goats have no legal move.' };
  }
  if (placed === BAGHCHAL_RULES.goats) {
    if (capturedAt !== undefined || game.placed < placed) next.repetitions = {};
    const key = positionKey(next);
    next.repetitions[key] = (next.repetitions[key] ?? 0) + 1;
    if (!next.result && next.repetitions[key] >= BAGHCHAL_RULES.repetitionDraw) {
      next.result = { winner: 'draw', reason: 'The same position and player to move occurred three times.' };
    }
  }
  if (!next.result && next.ply >= BAGHCHAL_RULES.turnLimit) {
    next.result = { winner: 'draw', reason: '400 turns reached without a winner.' };
  }
  return next;
}

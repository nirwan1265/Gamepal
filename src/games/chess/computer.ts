import { Chess, type Move } from 'chess.js';
import { drawReason, legalChessMove, positionKey, type ChessGame, type ChessMove } from './engine';

export const CHESS_DIFFICULTIES = {
  easy: { label: 'Easy', description: 'Chooses a random legal move.' },
  medium: { label: 'Medium', description: 'Looks ahead to your reply and values captures.' },
  hard: { label: 'Hard', description: 'Searches deeper and weighs piece placement.' },
} as const;
export type ChessDifficulty = keyof typeof CHESS_DIFFICULTIES;
type Choice = { move: ChessMove; depth: number };

const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100_000;

function evaluate(board: Chess, positional: boolean) {
  let whiteScore = 0;
  board.board().forEach((rank, row) => rank.forEach((piece, col) => {
    if (!piece) return;
    const side = piece.color === 'w' ? 1 : -1;
    const center = 7 - Math.abs(2 * row - 7) / 2 - Math.abs(2 * col - 7) / 2;
    const progress = side === 1 ? 6 - row : row - 1;
    let bonus = 0;
    if (piece.type === 'n' || piece.type === 'b') bonus = (positional ? 6 : 3) * center;
    if (piece.type === 'p') bonus = (positional ? 5 : 2) * progress + 2 * center;
    if (positional && piece.type === 'k' && row === (side === 1 ? 7 : 0) && (col === 2 || col === 6)) bonus = 25;
    whiteScore += side * (VALUE[piece.type] + bonus);
  }));
  return board.turn() === 'w' ? whiteScore : -whiteScore;
}

function priority(move: Move) {
  if (move.san.endsWith('#')) return MATE;
  return (move.captured ? 10 * VALUE[move.captured] - VALUE[move.piece] : 0) +
    (move.promotion ? VALUE[move.promotion] : 0) + (move.san.endsWith('+') ? 30 : 0);
}

export function* chessSearch(game: ChessGame, difficulty: ChessDifficulty,
  random = Math.random): Generator<Choice, Choice | undefined> {
  if (game.result) return;
  const board = new Chess(game.fen);
  const root = board.moves({ verbose: true }).sort((a, b) => priority(b) - priority(a));
  if (!root.length) return;
  if (difficulty === 'easy') {
    const index = Math.max(0, Math.min(root.length - 1, Math.floor(random() * root.length)));
    return { move: legalChessMove(root[index]), depth: 0 };
  }

  const hard = difficulty === 'hard';
  const limit = hard ? 3200 : 650;
  const budgetExceeded = Symbol('chess search budget');
  const counts = { ...game.positions };
  let nodes = 0;
  let best: Choice = { move: legalChessMove(root[0]), depth: 0 };
  yield best;

  function* visit(move: Move, depth: number, ply: number, alpha: number, beta: number): Generator<Choice, number> {
    // FENs from the same public legal-move generator preserve castling and en passant.
    const child = new Chess(move.after);
    const key = positionKey(move.after);
    counts[key] = (counts[key] ?? 0) + 1;
    try {
      return yield* search(child, counts[key], Number(move.after.split(' ')[4]), depth, ply, alpha, beta);
    } finally {
      if (--counts[key] === 0) delete counts[key];
    }
  }

  function* search(position: Chess, repetitions: number, halfMoves: number, depth: number, ply: number, alpha: number,
    beta: number): Generator<Choice, number> {
    if (++nodes > limit) throw budgetExceeded;
    if (nodes % 24 === 0) yield best;
    if (position.isCheckmate()) return -MATE + ply;
    if (drawReason(position, repetitions, halfMoves)) return 0;
    if (!depth) return position.isStalemate() ? 0 : evaluate(position, hard);

    const moves = position.moves({ verbose: true }).sort((a, b) => priority(b) - priority(a));
    if (!moves.length) return 0;
    let value = -Infinity;
    for (const move of moves) {
      const score = -(yield* visit(move, depth - 1, ply + 1, -beta, -alpha));
      value = Math.max(value, score);
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  }

  for (let depth = 1; depth <= (hard ? 4 : 2); depth++) {
    let bestScore = -Infinity;
    let bestMove = root[0];
    try {
      for (const move of root) {
        const score = -(yield* visit(move, depth - 1, 1, -Infinity, -bestScore));
        if (score > bestScore) {
          bestMove = move;
          bestScore = score;
        }
      }
    } catch (error) {
      if (error !== budgetExceeded) throw error;
      break;
    }
    best = { move: legalChessMove(bestMove), depth };
    if (bestScore >= MATE - depth) break;
    root.splice(root.indexOf(bestMove), 1);
    root.unshift(bestMove);
    yield best;
  }
  return best;
}

export async function chooseChessMove(game: ChessGame, difficulty: ChessDifficulty, signal: AbortSignal) {
  const deadline = Date.now() + (difficulty === 'hard' ? 1200 : 500);
  const search = chessSearch(game, difficulty);
  try {
    while (!signal.aborted) {
      const step = search.next();
      if (step.done || Date.now() >= deadline) return step.value?.move;
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
  } finally {
    search.return(undefined);
  }
}

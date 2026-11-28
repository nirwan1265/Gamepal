import { coordinates, jumpMiddle } from './board';
import { legalMoves, pieceMoves, play, type Baghchal, type Move } from './engine';

export const DIFFICULTIES = {
  easy: { label: 'Easy', depth: 1, nodes: 300, randomChance: .5, description: 'A relaxed opponent that sometimes plays a random move.' },
  medium: { label: 'Medium', depth: 2, nodes: 1600, randomChance: 0, description: 'Looks ahead to your reply and avoids simple traps.' },
  hard: { label: 'Hard', depth: 4, nodes: 8000, randomChance: 0, description: 'Searches further for captures and traps. Challenging, not unbeatable.' },
} as const;
export type Difficulty = keyof typeof DIFFICULTIES;
export type ComputerChoice = { move: Move; depth: number; nodes: number };

// Positive favours tigers. Both sides see exactly the same public board.
function evaluate(game: Baghchal, rootPly: number): number {
  if (game.result) return game.result.winner === 'draw' ? 0 :
    (game.result.winner === 'tigers' ? 1 : -1) * (100000 - (game.ply - rootPly));
  let mobility = 0, trapped = 0, centre = 0;
  const threatened = new Set<number>();
  game.board.forEach((piece, from) => {
    if (piece !== 'tigers') return;
    const moves = pieceMoves(game.board, from);
    mobility += moves.length;
    if (!moves.length) trapped++;
    for (const move of moves) {
      const goat = jumpMiddle(from, move.to);
      if (goat !== undefined) threatened.add(goat);
    }
    const { row, col } = coordinates(from);
    centre += 4 - Math.abs(row - 2) - Math.abs(col - 2);
  });
  return game.captured * 140 - trapped * 110 + mobility * 5 + threatened.size * 32 + centre * 3;
}

/** Incremental alpha-beta minimax. Yield after bounded work so the native/web
 * UI can paint and cancel. No transposition cache: repetition history matters. */
export function* computerSearch(game: Baghchal, difficulty: Difficulty, random: () => number = Math.random): Generator<void, ComputerChoice | undefined> {
  const options = DIFFICULTIES[difficulty], moves = legalMoves(game);
  if (!moves.length) return undefined;
  const pick = (count: number) => Math.min(count - 1, Math.max(0, Math.floor(random() * count)));
  if (options.randomChance && random() < options.randomChance) {
    return { move: moves[pick(moves.length)], depth: 0, nodes: 0 };
  }
  let nodes = 0;
  let answer: ComputerChoice = { move: moves[0], depth: 0, nodes: 0 };
  const limit = Symbol('search budget');
  type Child = { move: Move; state: Baghchal; score: number };
  function* children(state: Baghchal): Generator<void, Child[]> {
    const result: Child[] = [];
    for (const move of legalMoves(state)) {
      if (nodes >= options.nodes) throw limit;
      nodes++;
      if (nodes % 64 === 0) yield;
      const child = play(state, move);
      result.push({ move, state: child, score: evaluate(child, game.ply) });
    }
    return result.sort((a, b) => state.turn === 'tigers' ? b.score - a.score : a.score - b.score);
  }
  function* search(state: Baghchal, depth: number, score: number, alpha: number, beta: number): Generator<void, number> {
    if (depth === 0 || state.result) return score;
    const maximizing = state.turn === 'tigers';
    let value = maximizing ? -Infinity : Infinity;
    for (const child of yield* children(state)) {
      const next = yield* search(child.state, depth - 1, child.score, alpha, beta);
      value = maximizing ? Math.max(value, next) : Math.min(value, next);
      if (maximizing) alpha = Math.max(alpha, value); else beta = Math.min(beta, value);
      if (beta <= alpha) break;
    }
    return value;
  }
  // Keep only completed depths. A budget cut cannot favour partially searched
  // root moves over unexplored ones.
  for (let depth = 1; depth <= options.depth; depth++) {
    try {
      let bestScore = game.turn === 'tigers' ? -Infinity : Infinity;
      let best: Move[] = [];
      for (const child of yield* children(game)) {
        const score = yield* search(child.state, depth - 1, child.score, -Infinity, Infinity);
        if (game.turn === 'tigers' ? score > bestScore : score < bestScore) {
          bestScore = score; best = [child.move];
        } else if (score === bestScore) best.push(child.move);
      }
      answer = { move: best[pick(best.length)], depth, nodes };
      if (Math.abs(bestScore) > 90000) break;
    } catch (error) {
      if (error !== limit) throw error;
      break;
    }
  }
  return { ...answer, nodes };
}

export async function chooseComputerMove(game: Baghchal, difficulty: Difficulty, signal: AbortSignal, random?: () => number): Promise<ComputerChoice | undefined> {
  const search = computerSearch(game, difficulty, random);
  try {
    while (!signal.aborted) {
      const step = search.next();
      if (step.done) return step.value;
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    return undefined;
  } finally {
    search.return(undefined);
  }
}

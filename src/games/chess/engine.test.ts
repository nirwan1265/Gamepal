import { Chess, type Square } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { chessSquareAt } from './board';
import { chessSearch, chooseChessMove, type ChessDifficulty } from './computer';
import { chessView, createChessGame, playChess, type ChessGame, type ChessMove } from './engine';

function playSequence(game: ChessGame, sequence: [Square, Square][]) {
  return sequence.reduce((position, [from, to]) => playChess(position, { from, to }), game);
}

describe('Gamepal Chess', () => {
  it('starts with White and protects the king from a pinned piece move', () => {
    const initial = createChessGame();
    expect(chessView(initial)).toMatchObject({ turn: 'w' });
    expect(chessView(initial).moves).toHaveLength(20);
    const pinned = createChessGame('4r1k1/8/8/8/8/8/4R3/4K3 w - - 0 1');
    expect(chessView(pinned).moves).not.toContainEqual({ from: 'e2', to: 'd2' });
    expect(() => playChess(pinned, { from: 'e2', to: 'd2' })).toThrow();
    expect(playChess(pinned, { from: 'e2', to: 'e8' }).lastMove?.san).toBe('Rxe8+');
  });

  it('moves both pieces on a castle and forbids castling through an attack', () => {
    const game = createChessGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const castled = playChess(game, { from: 'e1', to: 'g1' });
    expect(castled.lastMove?.san).toBe('O-O');
    expect(new Chess(castled.fen).get('f1')).toEqual({ type: 'r', color: 'w' });
    const attacked = createChessGame('k4r2/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    expect(chessView(attacked).moves.some(move => move.from === 'e1' && move.to === 'g1')).toBe(false);
  });

  it('retains the immediate en passant capture in the serialized board', () => {
    const game = playSequence(createChessGame(), [['e2', 'e4'], ['a7', 'a6'], ['e4', 'e5'], ['d7', 'd5']]);
    const capture = playChess(game, { from: 'e5', to: 'd6' });
    expect(new Chess(capture.fen).get('d5')).toBeUndefined();
    expect(new Chess(capture.fen).get('d6')).toEqual({ type: 'p', color: 'w' });
    const delayed = playSequence(game, [['g1', 'f3'], ['g8', 'f6']]);
    expect(() => playChess(delayed, { from: 'e5', to: 'd6' })).toThrow();
  });

  it('offers all four promotion choices and validates the chosen piece', () => {
    const game = createChessGame('8/P7/8/8/8/8/7p/k6K w - - 0 1');
    expect(chessView(game).moves.filter(move => move.from === 'a7').map(move => move.promotion).sort())
      .toEqual(['b', 'n', 'q', 'r']);
    expect(() => playChess(game, { from: 'a7', to: 'a8' })).toThrow();
    expect(new Chess(playChess(game, { from: 'a7', to: 'a8', promotion: 'n' }).fen).get('a8'))
      .toEqual({ type: 'n', color: 'w' });
  });

  it('settles checkmate ahead of the move-count draw', () => {
    const game = createChessGame('7k/8/5KQ1/8/8/8/8/8 w - - 99 50');
    const mate = playChess(game, { from: 'g6', to: 'g7' });
    expect(mate.result).toEqual({ winner: 'w', reason: 'Checkmate' });
    expect(chessView(mate).moves).toEqual([]);
    expect(() => playChess(mate, { from: 'h8', to: 'g8' })).toThrow();
  });

  it('detects each draw used by the untimed preset', () => {
    const repeat: [Square, Square][] = [['g1', 'f3'], ['g8', 'f6'], ['f3', 'g1'], ['f6', 'g8']];
    expect(playSequence(createChessGame(), repeat).result).toBeUndefined();
    expect(playSequence(createChessGame(), [...repeat, ...repeat]).result)
      .toEqual({ winner: 'draw', reason: 'Threefold repetition' });
    expect(createChessGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').result?.reason).toBe('Stalemate');
    expect(createChessGame('7k/8/8/8/8/8/8/K7 w - - 0 1').result?.reason).toBe('Insufficient material');
    const fifty = playChess(createChessGame('7k/8/8/8/8/8/R7/K7 w - - 99 50'), { from: 'a2', to: 'a3' });
    expect(fifty.result?.reason).toBe('Fifty-move rule');
  });

  it('maps drag landing squares for White and Black with exact board bounds', () => {
    const board = { x: 100, y: 50, w: 240, h: 240 };
    expect(chessSquareAt({ x: 235, y: 245 }, board, 'w')).toBe('e2');
    expect(chessSquareAt({ x: 235, y: 245 }, board, 'b')).toBe('d7');
    expect(chessSquareAt({ x: 340, y: 290 }, board, 'w')).toBeUndefined();
  });
});

function finishSearch(game: ChessGame, difficulty: ChessDifficulty) {
  const search = chessSearch(game, difficulty, () => .5);
  let step = search.next();
  while (!step.done) step = search.next();
  return step.value!;
}

describe('offline Chess opponents', () => {
  it.each(['easy', 'medium', 'hard'] as const)('%s chooses a legal move without changing the position', difficulty => {
    const game = createChessGame();
    const before = JSON.stringify(game);
    const choice = finishSearch(game, difficulty);
    expect(chessView(game).moves).toContainEqual(choice.move);
    expect(JSON.stringify(game)).toBe(before);
    expect(choice.depth).toBeGreaterThanOrEqual({ easy: 0, medium: 2, hard: 3 }[difficulty]);
  });

  it.each(['medium', 'hard'] as const)('%s takes a forced mate in one', difficulty => {
    const game = createChessGame('7k/8/5KQ1/8/8/8/8/8 w - - 0 1');
    const move: ChessMove = finishSearch(game, difficulty).move;
    expect(playChess(game, move).result?.winner).toBe('w');
  });

  it('cancels search on route exit', async () => {
    const controller = new AbortController();
    const choice = chooseChessMove(createChessGame(), 'hard', controller.signal);
    controller.abort();
    expect(await choice).toBeUndefined();
  });
});

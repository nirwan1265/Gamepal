import { describe, expect, it } from 'vitest';
import { connected, EDGES, jumpMiddle, pointAt, pointPercent } from './board';
import { createBaghchal, legalMoves, pieceMoves, play, positionKey, trappedTigers, type Baghchal, type Piece } from './engine';

function movementFixture(): Baghchal {
  const g = createBaghchal();
  g.board = Array<Piece>(25).fill('goats');
  for (const i of [0, 4, 20, 24]) g.board[i] = 'tigers';
  g.board[7] = null;
  g.board[12] = null;
  g.placed = 19;
  return g;
}

describe('Baghchal board and turns', () => {
  it('maps drops to the rendered intersections across board sizes', () => {
    for (const width of [200, 230, 520]) {
      for (let index = 0; index < 25; index++) {
        const { x, y } = pointPercent(index);
        expect(pointAt(x * width / 100, y * width / 100, width, width, 22)).toBe(index);
      }
    }
    expect(pointAt(23, 23, 230, 230, 22)).toBe(0);
    expect(pointAt(46, 46, 230, 230, 22)).toBeUndefined();
    expect(pointAt(0, 0, 230, 230, 22)).toBeUndefined();
  });

  it('has exactly the drawn 56 undirected edges, without wrapping or extra diagonals', () => {
    expect(EDGES).toHaveLength(56);
    expect(connected(0, 6)).toBe(true);
    expect(connected(1, 7)).toBe(false);
    expect(connected(4, 5)).toBe(false);
    expect(connected(-1, 0)).toBe(false);
    expect(connected(0, .5)).toBe(false);
    expect(EDGES.every(([a,b]) => connected(b,a))).toBe(true);
    expect(jumpMiddle(0, 12)).toBe(6);
    expect(jumpMiddle(1, 13)).toBeUndefined();
    expect(jumpMiddle(0, 7)).toBeUndefined();
  });

  it('starts with four corner tigers and 21 goat placements; transitions do not mutate input', () => {
    const g = createBaghchal(), original = structuredClone(g);
    expect(g.board.filter(p => p === 'tigers')).toHaveLength(4);
    expect(legalMoves(g)).toHaveLength(21);
    const next = play(g, { from: null, to: 12 });
    expect(next.turn).toBe('tigers');
    expect(next.placed).toBe(1);
    expect(g).toEqual(original);
    expect(() => play(g, { from: null, to: 0 })).toThrow();
    expect(() => play(g, { from: null, to: 25 })).toThrow();
    expect(() => play(next, { from: 12, to: 7 })).toThrow();
  });

  it('permits early optional captures, removes one goat and ends the tiger turn', () => {
    const g = play(createBaghchal(), { from: null, to: 1 });
    expect(legalMoves(g)).toContainEqual({ from: 0, to: 5 });
    expect(legalMoves(g)).toContainEqual({ from: 0, to: 2 });
    const next = play(g, { from: 0, to: 2 });
    expect(next.board[0]).toBeNull();
    expect(next.board[1]).toBeNull();
    expect(next.board[2]).toBe('tigers');
    expect(next.captured).toBe(1);
    expect(next.placed).toBe(1);
    expect(next.turn).toBe('goats');
    expect(() => play(next, { from: 2, to: 3 })).toThrow();
  });

  it('rejects occupied landings, tiger jumps, missing diagonals, and goat jumps', () => {
    const board: Piece[] = Array(25).fill(null);
    board[0] = 'tigers'; board[1] = 'goats'; board[2] = 'goats';
    expect(pieceMoves(board, 0)).not.toContainEqual({ from: 0, to: 2 });
    board[2] = null; board[1] = 'tigers';
    expect(pieceMoves(board, 0)).not.toContainEqual({ from: 0, to: 2 });
    board[0] = 'goats'; board[1] = 'goats';
    expect(pieceMoves(board, 0)).not.toContainEqual({ from: 0, to: 2 });
    board[1] = 'tigers'; board[7] = 'goats';
    expect(pieceMoves(board, 1)).not.toContainEqual({ from: 1, to: 13 });
    board[0] = 'tigers'; board[6] = 'goats';
    expect(pieceMoves(board, 0)).toContainEqual({ from: 0, to: 12 });
  });

  it('freezes goats until the twentieth placement, then tigers play before goats move', () => {
    let g = movementFixture();
    expect(() => play(g, { from: 11, to: 12 })).toThrow();
    g = play(g, { from: null, to: 7 });
    expect(g.placed).toBe(20);
    expect(g.turn).toBe('tigers');
    expect(g.result).toBeUndefined();
    expect(g.repetitions[positionKey(g)]).toBe(1);
    g = play(g, { from: 0, to: 12 });
    expect(g.turn).toBe('goats');
    expect(legalMoves(g).every(m => m.from !== null)).toBe(true);
    expect(() => play(g, { from: null, to: 0 })).toThrow();
    expect(legalMoves(g)).toContainEqual({ from: 1, to: 0 });
  });

  it('wins at five captures, including during placement, and locks the finished game', () => {
    const g = play(createBaghchal(), { from: null, to: 1 });
    g.captured = 4; g.placed = 5;
    const next = play(g, { from: 0, to: 2 });
    expect(next.result?.winner).toBe('tigers');
    expect(legalMoves(next)).toEqual([]);
    expect(() => play(next, { from: null, to: 1 })).toThrow('finished');
  });

  it('recognizes a complete trap including jump routes, and can win during placement', () => {
    const g = movementFixture();
    g.board[12] = 'goats'; g.board[2] = null;
    expect(trappedTigers(g)).toBe(2);
    const next = play(g, { from: null, to: 2 });
    expect(next.result).toEqual({ winner: 'goats', reason: 'All four tigers are trapped.' });
    expect(trappedTigers(next)).toBe(4);
    // Captured goats reduce the number that can be on board, not the placement quota.
    g.placed = 19;
    g.board[17] = null; g.placed--; // 18 goats have entered play, 18 remain.
    const early = play(g, { from: null, to: 2 });
    expect(early.placed).toBe(19);
    expect(early.result?.winner).toBe('goats');
  });

  it('awards tigers the game if goats have no legal move', () => {
    const g = createBaghchal();
    g.board = Array<Piece>(25).fill('goats');
    for (const i of [2, 6, 8, 7]) g.board[i] = 'tigers';
    g.board[12] = null; g.placed = 20; g.turn = 'tigers';
    const next = play(g, { from: 7, to: 12 });
    expect(next.result).toEqual({ winner: 'tigers', reason: 'The goats have no legal move.' });
  });

  it('draws on third movement repetition with side to move included; capture resets counts', () => {
    let g = play(movementFixture(), { from: null, to: 7 });
    const capturing = play(g, { from: 0, to: 12 });
    g.repetitions[positionKey(capturing)] = 2;
    const reset = play(g, { from: 0, to: 12 });
    expect(reset.result).toBeUndefined();
    expect(reset.repetitions).toEqual({ [positionKey(reset)]: 1 });
    const goatMove = { from: 1, to: 0 };
    const preview = play(reset, goatMove);
    reset.repetitions[positionKey(preview)] = 2;
    expect(play(reset, goatMove).result?.winner).toBe('draw');
    expect(positionKey({ ...reset, turn: 'tigers' })).not.toBe(positionKey(reset));
  });

  it('draws at the turn limit but a winning move takes priority', () => {
    const g = createBaghchal(); g.ply = 399;
    expect(play(g, { from: null, to: 12 }).result?.winner).toBe('draw');
    const win = play(createBaghchal(), { from: null, to: 1 });
    win.ply = 399; win.captured = 4; win.placed = 5;
    expect(play(win, { from: 0, to: 2 }).result?.winner).toBe('tigers');
  });

  it('finishes seeded legal games while preserving pieces and placement counts', () => {
    let seed = 786;
    for (let run = 0; run < 30; run++) {
      let g = createBaghchal();
      while (!g.result) {
        const moves = legalMoves(g);
        expect(moves.length).toBeGreaterThan(0);
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        g = play(g, moves[seed % moves.length]);
        expect(g.board.filter(p => p === 'tigers')).toHaveLength(4);
        expect(g.board.filter(p => p === 'goats').length + g.captured).toBe(g.placed);
        expect(g.placed).toBeLessThanOrEqual(20);
        expect(g.ply).toBeLessThanOrEqual(400);
      }
      expect(['tigers', 'goats', 'draw']).toContain(g.result.winner);
    }
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { computerSearch, chooseComputerMove, DIFFICULTIES, type Difficulty } from './computer';
import { createBaghchal, legalMoves, play, type Baghchal, type Piece } from './engine';

function choose(game: Baghchal, level: Difficulty, random = () => .75) {
  const search = computerSearch(game, level, random);
  let step = search.next(), yields = 0;
  while (!step.done) { yields++; step = search.next(); }
  return { choice: step.value, yields };
}
function movement(): Baghchal {
  const g = createBaghchal(); g.board = Array<Piece>(25).fill('goats');
  for (const p of [0, 4, 20, 24]) g.board[p] = 'tigers';
  g.board[7] = null; g.board[12] = null; g.placed = 19;
  return play(g, { from: null, to: 7 });
}
afterEach(() => vi.useRealTimers());

describe('Baghchal computer', () => {
  it('offers genuinely different search depths and a relaxed random Easy branch', () => {
    const g = createBaghchal();
    const easy = choose(g, 'easy', () => 0);
    const medium = choose(g, 'medium');
    const hard = choose(g, 'hard');
    expect(easy.choice?.depth).toBe(0);
    expect(medium.choice?.depth).toBe(2);
    expect(hard.choice!.depth).toBeGreaterThan(medium.choice!.depth);
    expect(hard.choice!.nodes).toBeLessThanOrEqual(DIFFICULTIES.hard.nodes);
    expect(hard.yields).toBeGreaterThan(0);
  });

  it('returns only legal moves in both phases for both sides, without mutating state', () => {
    const movingTigers = movement();
    const movingGoats = play(movingTigers, { from: 0, to: 12 });
    const positions = [createBaghchal(), play(createBaghchal(), { from: null, to: 1 }), movingTigers, movingGoats];
    for (const level of Object.keys(DIFFICULTIES) as Difficulty[]) for (const state of positions) {
      const original = structuredClone(state);
      const first = choose(state, level).choice!;
      expect(legalMoves(state)).toContainEqual(first.move);
      expect(first.nodes).toBeLessThanOrEqual(DIFFICULTIES[level].nodes);
      expect(choose(state, level).choice).toEqual(first);
      expect(state).toEqual(original);
    }
  });

  it('Medium and Hard take a winning capture and complete a goat trap', () => {
    const hunt = play(createBaghchal(), { from: null, to: 1 });
    hunt.captured = 4; hunt.placed = 5;
    const trap = createBaghchal(); trap.board = Array<Piece>(25).fill('goats');
    for (const p of [0, 4, 20, 24]) trap.board[p] = 'tigers';
    trap.board[7] = null; trap.board[2] = null; trap.placed = 19;
    for (const level of ['medium', 'hard'] as const) {
      expect(play(hunt, choose(hunt, level).choice!.move).result?.winner).toBe('tigers');
      expect(play(trap, choose(trap, level).choice!.move).result?.winner).toBe('goats');
    }
  });

  it('Medium and Hard avoid placing the fifth captured goat into an immediate jump', () => {
    const g = createBaghchal(); g.captured = 4; g.placed = 4;
    for (const level of ['medium', 'hard'] as const) {
      const next = play(g, choose(g, level).choice!.move);
      expect(legalMoves(next).some(move => play(next, move).result?.winner === 'tigers')).toBe(false);
    }
  });

  it('does not propose moves in a finished game', () => {
    const g = createBaghchal(); g.result = { winner: 'draw', reason: 'Test finished board' };
    for (const level of Object.keys(DIFFICULTIES) as Difficulty[]) expect(choose(g, level).choice).toBeUndefined();
  });

  it('cancels before starting or between search slices; fresh search still works', async () => {
    vi.useFakeTimers();
    const cancelled = new AbortController(); cancelled.abort();
    expect(await chooseComputerMove(createBaghchal(), 'hard', cancelled.signal)).toBeUndefined();
    const controller = new AbortController();
    const pending = chooseComputerMove(createBaghchal(), 'hard', controller.signal, () => .75);
    controller.abort();
    await vi.runAllTimersAsync();
    expect(await pending).toBeUndefined();
    const fresh = createBaghchal();
    const next = chooseComputerMove(fresh, 'medium', new AbortController().signal, () => .75);
    await vi.runAllTimersAsync();
    expect(legalMoves(fresh)).toContainEqual((await next)!.move);
  });

  it('plays a complete solo-style game while maintaining all piece counts', () => {
    let game = createBaghchal(), seed = 432;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    while (!game.result) {
      const options = legalMoves(game);
      const move = game.turn === 'tigers' ? choose(game, 'medium', random).choice!.move : options[Math.floor(random() * options.length)];
      game = play(game, move);
      expect(game.board.filter(p => p === 'tigers')).toHaveLength(4);
      expect(game.board.filter(p => p === 'goats').length + game.captured).toBe(game.placed);
      expect(game.ply).toBeLessThanOrEqual(400);
    }
    expect(game.result).toBeDefined();
  });
});

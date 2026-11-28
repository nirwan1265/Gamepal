import { describe, expect, it } from 'vitest';
import { FINISHES, LEVELS, cellPosition, createGame, generateBoard, resolveTurn, snakeHead, takeTurn, type Board } from './engine';
import { jumpPath, squareCenter } from './paths';

const patrolBoard: Board = {
  finish: 100,
  level: 'hard',
  jumps: [{ from: 20, to: 6 }, { from: 30, to: 40 }],
};

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

describe('Snakes and ladders', () => {
  it('generates the level mix and reserves distinct safe endpoints at each board length', () => {
    for (const finish of FINISHES) {
      const total = 2 * Math.floor(finish / 24);
      for (const level of LEVELS) {
        const easyLadders = Math.round(total * 0.75);
        const ladderCount = { easy: easyLadders, medium: total / 2, hard: total - easyLadders }[level];
        const samples = [() => 0, () => 0.99999, ...Array.from({ length: 20 }, (_, i) => seededRandom(i + 1))];
        for (const random of samples) {
          const board = generateBoard(finish, level, random);
          const ends = board.jumps.flatMap(({ from, to }) => level === 'hard' && from > to
            ? [from - 1, from, from + 1, to]
            : [from, to]);
          expect(board.jumps).toHaveLength(total);
          expect(board.jumps.filter(jump => jump.from < jump.to)).toHaveLength(ladderCount);
          expect(new Set(ends).size).toBe(ends.length);
          expect(ends.every(n => n > 1 && n < finish)).toBe(true);
          if (level === 'hard') {
            const heads = board.jumps.filter(jump => jump.from > jump.to).map(jump => jump.from).sort((a, b) => a - b);
            expect(heads.slice(1).every((head, i) => head - heads[i] >= 5)).toBe(true);
          }
        }
        expect(generateBoard(finish, level, seededRandom(1))).not.toEqual(generateBoard(finish, level, seededRandom(2)));
      }
    }
  });

  it('climbs and slides only on landing on Medium and permits shared squares', () => {
    let game = createGame(['A', 'B'], { finish: 100, level: 'medium', jumps: [{ from: 4, to: 30 }, { from: 32, to: 6 }] });
    game = takeTurn(game, 4);
    expect(game.positions).toEqual([30, 0]);
    game = takeTurn(game, 4);
    expect(game.positions).toEqual([30, 30]);
    game = takeTurn(game, 2);
    expect(game.positions).toEqual([6, 30]);
    expect(game.current).toBe(1);
    expect(game.headStep).toBe(0);
  });

  it('moves Hard heads one square per turn, back through home and then forward', () => {
    let game = createGame(['A', 'B'], patrolBoard);
    const head = () => snakeHead(patrolBoard.jumps[0], game.headStep);
    const route = [head()];
    for (let turn = 0; turn < 4; turn++) {
      game = takeTurn(game, 1);
      route.push(head());
    }
    expect(route).toEqual([20, 19, 20, 21, 20]);
  });

  it('bites tokens on both current and incoming heads before the active token can leave', () => {
    const game = { ...createGame(['A', 'B', 'C'], patrolBoard), positions: [19, 20, 21] };
    const { next, bites, start, landing, jump } = resolveTurn(game, 4);
    expect(game.positions).toEqual([19, 20, 21]);
    expect(bites.map(({ seat, from, snake }) => [seat, from, snake.to])).toEqual([[0, 19, 6], [1, 20, 6]]);
    expect({ start, landing, jump }).toEqual({ start: 6, landing: 10, jump: undefined });
    expect(next.positions).toEqual([10, 6, 21]);
    expect(next.message).toContain('A got bitten: 19 → 6.');
    expect(next.message).toContain('B got bitten: 20 → 6.');
    expect(next.message).toContain('A rolled 4. 6 → 10.');
    expect(next.current).toBe(1);
  });

  it('uses the head’s new square on landing, including when a token was safe before its roll', () => {
    const game = { ...createGame(['A', 'B'], patrolBoard), positions: [16, 0] };
    expect(takeTurn(game, 3).positions).toEqual([6, 0]);
    expect(takeTurn(game, 4).positions).toEqual([20, 0]);
    expect(takeTurn(game, 5).positions).toEqual([21, 0]);
    const next = takeTurn(takeTurn(game, 4), 1);
    expect(next.positions).toEqual([6, 1]);
    expect(next.message).toContain('A got bitten: 20 → 6.');
  });

  it('keeps the landed square separate from a jump destination and traces the visible path', () => {
    const game = { ...createGame(['A', 'B'], patrolBoard), positions: [16, 0] };
    const bite = resolveTurn(game, 3);
    expect([bite.start, bite.landing, bite.next.positions[0]]).toEqual([16, 19, 6]);
    const slide = jumpPath(bite.jump!, bite.landing, patrolBoard.finish);
    expect(slide[0]).toEqual(squareCenter(19, 100));
    expect(slide[1]).toEqual(squareCenter(20, 100));
    expect(slide.at(-1)).toEqual(squareCenter(6, 100));
    expect(slide.length).toBeGreaterThan(3);

    const climb = resolveTurn({ ...game, positions: [28, 0] }, 2);
    expect([climb.start, climb.landing, climb.next.positions[0]]).toEqual([28, 30, 40]);
    expect(jumpPath(climb.jump!, climb.landing, 100)).toEqual([squareCenter(30, 100), squareCenter(40, 100)]);
  });

  it('handles exact finish, reach-or-pass finish, winner lock and bad dice', () => {
    const game = { ...createGame(['A', 'B'], { finish: 100, level: 'medium', jumps: [] }), positions: [98, 0] };
    expect(takeTurn(game, 6).positions[0]).toBe(98);
    expect(takeTurn(game, 2).winner).toBe(0);
    const won = takeTurn({ ...game, exact: false }, 6);
    expect(won.winner).toBe(0);
    expect(() => takeTurn(won, 1)).toThrow();
    expect(() => takeTurn(game, 0)).toThrow();
  });

  it('maps unique serpentine squares and completes a seeded race at each length and level', () => {
    for (const finish of FINISHES) {
      const points = Array.from({ length: finish }, (_, i) => cellPosition(i + 1, finish).join(','));
      expect(new Set(points).size).toBe(finish);
      for (const level of LEVELS) {
        const random = seededRandom(81);
        let game = createGame(['A', 'B', 'C', 'D'], generateBoard(finish, level, random));
        for (let turn = 0; turn < finish * 15 && game.winner === undefined; turn++) {
          game = takeTurn(game, 1 + Math.floor(random() * 6));
        }
        expect(game.winner).toBeDefined();
      }
    }
  });
});

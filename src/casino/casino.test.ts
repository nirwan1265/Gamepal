import { describe, it, expect } from 'vitest';
import { throughExit } from '../world/exitDoor';
import {
  clear,
  exit,
  spawn,
  barZ,
  fountainZ,
  prizeX,
  prizeZ,
  prizeView,
  prizeGuards,
  serverAt,
  nearby,
  floor,
  approach,
  slots,
  labels,
  stationLabel,
  type GameId,
} from './floor';
import {
  play,
  poker,
  initial,
  winningRuns,
  toggleBet,
  totalStake,
  crossLines,
  linePay,
  twentyOne,
  canStart,
  raiseBy,
  starting,
  wheel,
  type Round,
} from './round';

describe('Soltini floor', () => {
  it('lets walkers reach both exit doors from spawn without leaving on arrival', () => {
    expect(throughExit(exit, spawn)).toBe(false);
    for (const x of [-1.5, 0, 1.5]) {
      for (let z = spawn.z; z > -3.3; z -= 0.1) expect(clear(x, z)).toBe(true);
      expect(throughExit(exit, { x, z: -2 })).toBe(false);
      expect(throughExit(exit, { x, z: -3.2 })).toBe(true);
    }
    expect(clear(3, -3)).toBe(false);
    expect(clear(0, -3.8)).toBe(false);
  });

  it('keeps both sides of the carpet clear from the entrance around the waterfall to Sky Bar', () => {
    for (let z = spawn.z; z < barZ - 2.4; z += 0.1) {
      const x = Math.sqrt(Math.max(0, 3.8 ** 2 - (z - fountainZ) ** 2));
      for (const side of [-1, 1]) expect(clear(side * x, z)).toBe(true);
    }
    expect(floor.filter((s) => s.game).every((s) => Math.abs(s.x) > 4)).toBe(true);
  });

  it('offers unique numbered destinations with five tables for every card game', () => {
    expect(new Set(floor.map(stationLabel)).size).toBe(floor.length);
    expect(floor.filter((s) => s.kind === 'Slots')).toHaveLength(30);
    expect(floor.filter((s) => s.kind === 'Lobby')).toHaveLength(2);
    for (const { name } of slots) expect(floor.filter((s) => s.name === name)).toHaveLength(6);
    for (const s of floor.filter(
      (s) =>
        s.kind === 'Tables' &&
        ['blackjack', 'baccarat', 'three', 'holdem', 'pai', 'stud', 'ultimate'].includes(s.game!),
    )) {
      expect(floor.filter((t) => t.name === s.name).map((t) => t.number)).toEqual([1, 2, 3, 4, 5]);
    }
  });

  it('keeps every numbered destination reachable on foot from the foyer', () => {
    const queue = [spawn],
      visited = new Set<string>();
    const key = (x: number, z: number) => Math.round(x * 4) + ',' + Math.round(z * 4);
    for (let i = 0; i < queue.length; i++) {
      const { x, z } = queue[i];
      for (const [a, b] of [
        [x + 0.25, z],
        [x - 0.25, z],
        [x, z + 0.25],
        [x, z - 0.25],
      ]) {
        if (!visited.has(key(a, b)) && clear(a, b)) {
          visited.add(key(a, b));
          queue.push({ x: a, z: b });
        }
      }
    }
    for (const s of floor) {
      const p = approach(s);
      expect(nearby(p), stationLabel(s)).toBe(s);
      expect(clear(s.x, s.z)).toBe(false);
      expect(clear(p.x, p.z) && visited.has(key(p.x, p.z)), stationLabel(s)).toBe(true);
    }
  });
  it('keeps visitors outside the prize ropes and the three guards clear of games', () => {
    expect(prizeGuards).toHaveLength(3);
    expect(clear(prizeX, prizeZ)).toBe(false);
    expect(clear(prizeView.x, prizeView.z)).toBe(true);
    expect(nearby(prizeView)).toBeUndefined();
    for (const p of prizeGuards) {
      expect(clear(p.x, p.z)).toBe(false);
      expect(nearby(p)).toBeUndefined();
    }
  });
  it('keeps the yellow runner clear from the entrance around the pool to Sky Bar', () => {
    for (let z = 0; z < 75; z += 0.2) {
      const bypass = Math.sqrt(Math.max(0, 16 - (z - 14) ** 2));
      for (const side of [-1, 1]) expect(clear(side * bypass, z)).toBe(true);
    }
    for (const s of floor.filter((s) => s.game)) expect(Math.abs(s.x)).toBeGreaterThan(4);
  });
  it('leaves both service aisles open around the fountain and tables', () => {
    for (let t = 0; t < 105; t += 0.25)
      for (let i = 0; i < 3; i++) {
        const { x, z } = serverAt(i, t);
        if (!clear(x, z)) throw Error('Blocked service at ' + x + ',' + z);
      }
  });
});
describe('Soltini house rounds', () => {
  const draw = (id: GameId, n: number, change: Partial<Round> = {}) =>
    play({ ...initial(id, 500), ...change }, starting(id), () => n);
  it('locks the value of each roulette pick, including numbers', () => {
    let s = toggleBet({ ...initial('roulette', 100), bets: [] }, 'Red');
    s = toggleBet({ ...s, stake: 10 }, 'Even');
    expect(totalStake(s)).toBe(15);
    expect(play(s, 'Spin', () => 18 / 37)).toMatchObject({ chips: 115, net: 15 });
    s = toggleBet({ ...s, stake: 25 }, '18');
    expect(play(s, 'Spin', () => 18 / 37)).toMatchObject({ chips: 990, wager: 40 });
    expect(totalStake(toggleBet(s, '18'))).toBe(15);
    expect(totalStake(toggleBet(s, 'Red'))).toBe(60);
    expect(canStart({ ...s, chips: 39 })).toBe(false);
  });
  it('charges ten per enabled line and refuses unaffordable diagonals', () => {
    const s = { ...initial('slot', 29), stake: 10 };
    expect(totalStake(s)).toBe(10);
    expect(totalStake({ ...s, choice: crossLines })).toBe(30);
    expect(canStart({ ...s, choice: crossLines })).toBe(false);
    expect(play({ ...s, choice: crossLines, chips: 30 }, 'Spin', () => 0)).toMatchObject({
      wager: 30,
      chips: 240,
    });
  });
  it('charges each roulette pick once, adds overlapping returns and logs newest first', () => {
    const bets = ['Black', 'Even', '20', '0'];
    const first = draw('roulette', 20 / 37, { bets: bets.map((pick) => ({ pick, amount: 5 })) });
    expect(first).toMatchObject({ chips: 680, wager: 20, net: 180, history: [20] });
    expect(play(first, starting('roulette'), () => 0)).toMatchObject({ chips: 840, history: [0, 20] });
    for (const list of [[], ['Red', 'Red'], ['37'], bets])
      expect(canStart({ ...initial('roulette', 15), bets: list.map((pick) => ({ pick, amount: 5 })) })).toBe(
        false,
      );
  });
  it('rejects underfunded deals, second deals, and invalid actions', () => {
    expect(canStart(initial('three', 5))).toBe(false);
    expect(canStart(initial('keno', 500))).toBe(false);
    const s = draw('holdem', 0);
    expect(play(s, 'Deal', () => 0)).toBe(s);
    expect(play(s, 'Hit', () => 0)).toBe(s);
    expect(play({ ...s, chips: 0 }, 'Raise', () => 0).wager).toBe(5);
  });
  it('scores ace-low straights, three-card straights, kickers, full houses and soft aces', () => {
    expect(poker([12, 0, 1, 2, 3]).type).toBe(8);
    expect(poker([12, 0, 1, 2, 3]).score).toBeLessThan(poker([0, 1, 2, 3, 4]).score);
    expect(poker([0, 1, 15]).score).toBeGreaterThan(poker([0, 1, 3]).score);
    expect(poker([0, 13, 10, 7, 5]).score).toBeGreaterThan(poker([0, 13, 10, 7, 4]).score);
    expect(poker([1, 14, 27, 2, 15]).type).toBe(6);
    expect(twentyOne([12, 25, 7])).toBe(21);
    expect(twentyOne([12, 25, 7, 9])).toBe(21);
  });
  it('pays only the chosen wheel pocket and treats green zero separately', () => {
    expect(draw('roulette', 0).chips).toBe(495);
    expect(draw('roulette', 0, { choice: 'Even' }).chips).toBe(495);
    expect(draw('roulette', 0, { choice: '0' }).chips).toBe(675);
    expect(draw('roulette', 1 / 37).chips).toBe(505);
    expect(draw('wheel', 0, { choice: '1' }).chips).toBe(505);
  });
  it('resolves the point without another charge and excludes triples from size bets', () => {
    const s = draw('craps', 0.17);
    expect(s.point).toBe(4);
    expect(s.chips).toBe(495);
    expect(play(s, 'Roll again', () => 0.17).chips).toBe(505);
    expect(draw('sic', 0.2).chips).toBe(495);
    expect(draw('sic', 0.2, { choice: 'Triple' }).chips).toBe(645);
  });
  it('matches wild leading symbols and only pays configured rows', () => {
    expect(linePay([0, 3, 0, 1], true)).toBe(8);
    expect(linePay([0, 3, 0, 1], false)).toBe(0);
    expect(draw('slot', 0).net).toBe(35);
    expect(draw('slot', 0, { bank: 2, choice: 'rows' }).net).toBe(105);
    expect(draw('slot', 0, { bank: 3 }).net).toBe(370);
  });
  it('highlights only paid symbols across the five cabinets, including leading lotus wilds', () => {
    const row = [0, 3, 0, 3, 1];
    expect(winningRuns({ bank: 3, numbers: [...row, ...row, ...row] })).toEqual([0, 4, 0]);
    expect(winningRuns({ bank: 4, numbers: [...row, ...row, ...row] })).toEqual([0, 0, 0]);
    for (const [bank, spec] of slots.entries()) {
      const s = draw('slot', 0, { bank, choice: 'rows' });
      expect(winningRuns(s)).toEqual(
        spec.lines === 3 ? [spec.width, spec.width, spec.width] : [0, spec.width, 0],
      );
      expect(new Set(spec.icons).size).toBe(spec.icons.length);
    }
  });
  it('keeps held cards, draws twenty unique keno numbers and respects the raise windows', () => {
    const v = draw('video', 0);
    const d = play({ ...v, selected: v.hand.slice(0, 2) }, 'Draw', () => 0);
    expect(d.hand.slice(0, 2)).toEqual(v.hand.slice(0, 2));
    expect(d.hand.slice(2)).not.toEqual(v.hand.slice(2));
    expect(new Set(draw('keno', 0, { selected: [1, 2, 3, 4, 5] }).numbers).size).toBe(20);
    let u = draw('ultimate', 0.2);
    for (const amount of [15, 10, 5]) {
      expect(raiseBy(u)).toBe(amount);
      expect(play(u, 'Raise', () => 0).board).toHaveLength(5);
      u = play(u, 'Check', () => 0);
    }
    expect(u.phase).toBe('done');
  });
  it('can settle every game with reproducible deals and conserved stakes', () => {
    for (const id of Object.keys(labels) as GameId[]) {
      let seed = 37;
      const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 20; i++) {
        let s = play(
          { ...initial(id, 500), selected: id === 'keno' ? [1, 2, 3, 4, 5] : [] },
          starting(id),
          rng,
        );
        const first = s;
        if (id === 'pai') {
          for (const a of first.hand)
            for (const b of first.hand)
              if (a < b && s.phase === 'turn') s = play({ ...first, selected: [a, b] }, 'Compare', rng);
        }
        for (let j = 0; s.phase === 'turn' && j < 100; j++) {
          const action =
            id === 'craps'
              ? 'Roll again'
              : id === 'video'
                ? 'Draw'
                : id === 'blackjack'
                  ? 'Stand'
                  : id === 'holdem' || id === 'ultimate'
                    ? 'Raise'
                    : 'Call';
          s = play(s, action, rng);
        }
        expect(s.phase, id).toBe('done');
        expect(s.chips, id).toBe(500 + s.net);
        const cards = s.hand.concat(s.dealer, s.board);
        expect(new Set(cards).size).toBe(cards.length);
      }
    }
  });
});

describe('Big Six draws', () => {
  it('lands on the drawn slice, so equal values are spread around the wheel', () => {
    const seen = new Map<number, number>();
    for (let k = 0; k < 24; k++) {
      const r = play({ ...initial('wheel', 500), choice: '1' }, starting('wheel'), () => (k + 0.5) / 24);
      expect(r.slice).toBe(k);
      expect(r.numbers[0]).toBe(wheel[k]);
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    expect(seen.size).toBe(24);
    expect(wheel.filter((n) => n === 1)).toHaveLength(12);
  });
});

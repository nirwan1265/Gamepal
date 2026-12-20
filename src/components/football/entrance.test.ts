import { expect, it } from 'vitest';
import { formations } from '../../games/football/formations';
import { rules, start } from '../../games/football/engine';
import { entranceDuration, enteringPlayers } from './entrance';

it.each(formations)(
  '%s runs both teams through the gate in pairs without changing kickoff or blocking a lane',
  (name) => {
    const game = start(1, 'Normal', undefined, name);
    const counts = new Set<number>();
    for (let frame = 0; frame < 60 * entranceDuration; frame++) {
      const runners = enteringPlayers(game.players, frame / 60);
      counts.add(runners.length);
      expect(runners.filter((p) => !p.side)).toHaveLength(runners.length / 2);
      for (const p of runners) {
        if (p.z <= -rules.width) expect(Math.abs(p.x)).toBeLessThan(1);
        expect(p.side ? p.x : -p.x).toBeGreaterThan(0);
        for (const q of runners)
          if (p.id < q.id) {
            expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(rules.playerDiameter);
          }
      }
    }
    expect([...counts]).toEqual([2, 4, 6, 8, 10, 12, 14]);
    expect(enteringPlayers(game.players, entranceDuration - 1 / 60)).toEqual(game.players);
    expect(enteringPlayers(game.players, entranceDuration)).toBe(game.players);
    expect(game).toEqual(start(1, 'Normal', undefined, name));
  },
);

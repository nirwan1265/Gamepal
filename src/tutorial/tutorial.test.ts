import { describe, expect, it } from 'vitest';
import { compareFlashHands } from '../games/flash/engine';
import { createFlashRound, playFlash, type FlashAction } from '../games/flash/table';
import { arrival } from '../lounge/life';
import { spawn } from '../lounge/foothills';
import { houses, houseView, onBuilding } from '../lounge/village';
import { lessonDeck, lessonMove } from './flashLesson';
import { chautari, lessons, stepsOf, type LessonId } from './lessons';
import { arrive, begin, end, next, readTutorial, screenOf, stepNow, type Tutorial } from './state';
import { wayTo } from './way';

const fresh = readTutorial(null, false);
/** The welcome at a named step. */
const at = (id: string): Tutorial => {
  let t = fresh;
  while (stepNow(t)?.id !== id) t = next(t);
  return t;
};

describe('who sees the welcome', () => {
  it('starts for a new player only', () => {
    expect(stepNow(fresh)?.id).toBe('hello');
    expect(readTutorial(null, true)).toEqual({ version: 1, done: ['welcome'] });
    expect(readTutorial('{broken', true).now).toBeUndefined();
  });
  it('goes on where it was after the app was closed, and does not come back when done', () => {
    const t = at('zoom');
    expect(readTutorial(JSON.stringify(t), true)).toEqual(t);
    const over = end(t);
    expect(stepNow(readTutorial(JSON.stringify(over), true))).toBeUndefined();
    expect(begin(over, 'welcome').now).toEqual({ lesson: 'welcome', step: 0 });
  });
  it('drops a step that no longer exists', () => {
    expect(readTutorial('{"version":1,"done":[],"now":{"lesson":"welcome","step":99}}', true).now).toBeUndefined();
  });
});

describe('moving between screens', () => {
  it('follows the player into the game and back', () => {
    let t = arrive(at('play'), '/game/flash');
    expect(stepNow(t)?.id).toBe('press-play');
    t = arrive(t, '/play/flash');
    expect(stepNow(t)?.id).toBe('peek');
    expect(stepNow(arrive(at('leave'), chautari))?.id).toBe('phone');
  });
  it('goes back to the way to the game when the player leaves half way', () => {
    for (const id of ['press-play', 'peek', 'show']) expect(stepNow(arrive(at(id), chautari))?.id, id).toBe('play');
  });
  it('waits while the player is somewhere else', () => {
    expect(arrive(at('walk'), '/settings')).toEqual(at('walk'));
    expect(arrive(at('phone'), '/game/flash')).toEqual(at('phone'));
    expect([screenOf('/'), screenOf('/lounge'), screenOf('/kathmandu')]).toEqual([chautari, chautari, '/kathmandu']);
  });
});

it('every step can be finished, and only talking steps have a button', () => {
  for (const lesson of Object.keys(lessons) as LessonId[]) {
    const steps = stepsOf(lesson);
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
    for (const s of steps) expect(!!s.next, s.id).toBe(s.need === 'next');
  }
});

it('the practice hand is won by playing it as the guide says', () => {
  let round = createFlashRound(['You', 'A', 'B'], 10, [0, 0, 0], 2, lessonDeck());
  const play = (a: FlashAction) => (round = playFlash(round, a, 'a23-high'));
  expect(round.currentPlayer).toBe(0);
  expect(new Set(round.players.flatMap((p) => p.hand.map((c) => c.id))).size).toBe(9);
  for (const other of [1, 2]) expect(compareFlashHands(round.players[0].hand, round.players[other].hand)).toBeGreaterThan(0);
  for (const card of round.players[0].hand) play({ type: 'see', id: card.id });
  play({ type: 'bet', amount: 20 });
  for (let n = 0; round.currentPlayer; n++) {
    expect(n).toBeLessThan(5);
    play(lessonMove(round));
  }
  play({ type: 'show' });
  expect(round.winnerId).toBe(0);
  expect(round.result![0].change).toBeGreaterThan(0);
});

it('the arrow leads from the gate to the tea shop and on to Flash without crossing a building', () => {
  const tea = arrival('Chiya Pasal'),
    flash = houseView(houses.find((h) => h.game.slug === 'flash')!);
  for (const [from, goal] of [[spawn, tea], [tea, flash], [{ x: 21.8, z: 12.6 }, flash], [{ x: -24, z: 14 }, tea], [{ x: 60, z: 33 }, flash]]) {
    let p = { ...from },
      walked = 0;
    while (Math.hypot(goal.x - p.x, goal.z - p.z) > 0.3) {
      const { point } = wayTo(p, goal);
      const d = Math.hypot(point.x - p.x, point.z - p.z),
        step = Math.min(0.5, d);
      p = { x: p.x + ((point.x - p.x) * step) / d, z: p.z + ((point.z - p.z) * step) / d };
      expect(onBuilding(p.x, p.z), `${p.x}, ${p.z}`).toBe(false);
      expect((walked += step)).toBeLessThan(150);
    }
  }
});

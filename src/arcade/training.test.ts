import { it, expect } from 'vitest';
import { recordGame, initialProgress, restoreProgress } from './progress';
import { cost, starter, upgrade, skillKeys, tier } from './training';
it('awards finished outdoor matches and spends on only the chosen skill', () => {
  const play = { slug: 'volleyball', won: true, solo: true, day: '2026-12-19' };
  let state = recordGame(initialProgress, { ...play, slug: 'chess' });
  expect(state.training.stars).toBe(0);
  for (let i = 0; i < 4; i++) state = recordGame(state, play);
  expect(state.training.stars).toBe(100);
  const trained = upgrade(state.training, 'power');
  expect(trained.ratings.power).toBe(51);
  expect(trained.stars).toBe(0);
  expect(upgrade(trained, 'power')).toBe(trained);
  expect(cost(trained.ratings.power)).toBe(110);
  expect(cost(trained.ratings.speed)).toBe(100);
  const next = recordGame({ ...state, training: trained }, { ...play, slug: 'table-tennis', won: false });
  expect(next.training.stars).toBe(10);
  expect(restoreProgress(JSON.parse(JSON.stringify(next)), play.day)).toEqual(next);
});
it('starts everyone at average, caps each skill and migrates older saves', () => {
  expect(restoreProgress(JSON.parse('{"stats":{},"today":{},"questCash":2}'), '').training).toEqual(starter);
  let state = { ...starter, stars: 1000000 };
  for (const skill of skillKeys) {
    expect(tier(state.ratings[skill])).toBe('Average');
    for (let i = 0; i < 50; i++) state = upgrade(state, skill);
    expect(state.ratings[skill]).toBe(100);
    expect(upgrade(state, skill)).toBe(state);
  }
});
it('adds football skills to existing profiles without spending stars or changing volleyball', () => {
  const old = { ...initialProgress, training: { stars: 120, ratings: { power: 72, speed: 60 } } };
  const { training } = restoreProgress(JSON.parse(JSON.stringify(old)), '');
  expect(training.ratings.control).toBe(50);
  expect(training.ratings.passing).toBe(50);
  const trained = upgrade(training, 'passing');
  expect(trained.stars).toBe(20);
  expect(restoreProgress({ ...initialProgress, training: trained }, '').training.ratings.passing).toBe(51);
  const next = upgrade(training, 'control');
  expect(next.ratings).toMatchObject({ control: 51, slideDistance: 50, shotPower: 50, power: 72, speed: 60, tackling: 50 });
  expect(next.stars).toBe(20);
  expect(restoreProgress({ ...initialProgress, training: next }, '').training).toEqual(next);
});

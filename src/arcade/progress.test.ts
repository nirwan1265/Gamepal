import { expect, it } from 'vitest';
import { initialProgress, questsFor, recordGame, restoreProgress, soleLeader } from './progress';

it('keeps solo wins, losses and wagers independent of a shared table', () => {
  const event = { day: '2026-12-18', slug: 'flash', solo: true, won: true, wagered: 20, change: 40 };
  let state = recordGame(initialProgress, event);
  state = recordGame(state, { ...event, won: false, change: -20 });
  state = recordGame(state, { ...event, solo: false });
  expect(state.stats.flash).toEqual({ played: 3, solo: 2, wins: 1, spent: 20, net: 20, wagered: 40 });
  expect(soleLeader([1, 0, 1])).toBe(false);
  expect(soleLeader([1, 0, -1])).toBe(true);
});

it('resets quest counts on the local day boundary but retains lifetime plays', () => {
  const event = { day: '2026-12-18', solo: true, won: false };
  const state = ['marriage', 'marriage', 'chess', 'joker'].reduce(
    (s, slug) => recordGame(s, { ...event, slug }), initialProgress);
  expect(questsFor(state, '2026-12-18').map(q => q.count)).toEqual([2, 1, 3]);
  expect(questsFor(state, '2026-12-19').map(q => q.count)).toEqual([0, 0, 0]);
  const next = recordGame(state, { ...event, slug: 'marriage', day: '2026-12-19' });
  expect(next.today).toEqual({ marriage: 1 });
  expect(next.stats.marriage.played).toBe(3);
});

it('credits each threshold once and carries weekly goals across days until local Monday', () => {
  const play = (state: typeof initialProgress, slug: string, day = '2026-12-20') =>
    recordGame(state, { slug, day, won: false, solo: false });
  let state = play(initialProgress, 'marriage', '2026-12-19');
  expect(state.questCash).toBe(1);
  state = play(play(state, 'marriage'), 'chess');
  expect(state.questCash).toBe(5);
  for (const slug of ['ludo', 'joker', 'flash', 'kitti', ...Array(10).fill('chess')]) state = play(state, slug);
  expect(state.questCash).toBe(24);
  const monday = play(state, 'chess', '2026-12-21');
  expect(monday.questCash).toBe(25);
  expect(monday.weekly).toEqual({ chess: 1 });
  expect(monday.stats.chess.played).toBe(12);
});

it('counts saved daily progress once and handles weeks spanning New Year', () => {
  const old = JSON.parse('{"stats":{},"day":"2026-12-31","today":{"chess":1,"marriage":2}}');
  const restored = restoreProgress(old, old.day);
  expect(restored.questCash).toBe(4);
  expect(restoreProgress(restored, old.day)).toEqual(restored);
  expect(questsFor(restored, '2027-1-1', 'Weekly').map(q => q.count)).toEqual([3,1,2]);
  expect(questsFor(restored, '2027-1-4', 'Weekly').map(q => q.count)).toEqual([0,0,0]);
});

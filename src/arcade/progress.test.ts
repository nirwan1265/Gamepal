import { expect, it } from 'vitest';
import { initialProgress, questsFor, recordGame, soleLeader } from './progress';

it('keeps solo wins, losses and wagers independent of a shared table', () => {
  const event = { day: 'today', slug: 'flash', solo: true, won: true, wagered: 20, change: 40 };
  let state = recordGame(initialProgress, event);
  state = recordGame(state, { ...event, won: false, change: -20 });
  state = recordGame(state, { ...event, solo: false });
  expect(state.stats.flash).toEqual({ played: 3, solo: 2, wins: 1, spent: 20, net: 20, wagered: 40 });
  expect(soleLeader([1, 0, 1])).toBe(false);
  expect(soleLeader([1, 0, -1])).toBe(true);
});

it('resets quest counts on the local day boundary but retains lifetime plays', () => {
  const event = { day: 'today', solo: true, won: false };
  const state = ['marriage', 'marriage', 'chess', 'joker'].reduce(
    (s, slug) => recordGame(s, { ...event, slug }), initialProgress);
  expect(questsFor(state, 'today').map(q => q.count)).toEqual([2, 1, 3]);
  expect(questsFor(state, 'tomorrow').map(q => q.count)).toEqual([0, 0, 0]);
  const next = recordGame(state, { ...event, slug: 'marriage', day: 'tomorrow' });
  expect(next.today).toEqual({ marriage: 1 });
  expect(next.stats.marriage.played).toBe(3);
});

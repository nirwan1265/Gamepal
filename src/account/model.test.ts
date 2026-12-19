import { describe, expect, it } from 'vitest';
import { initialProgress, recordGame } from '../arcade/progress';
import { profileKey, profileName, totals } from './model';

describe('player profile', () => {
  it('keeps solo wins and pass-and-play completions distinct', () => {
    expect(totals(initialProgress)).toMatchObject({ level: 1, rate: 0, played: 0 });
    let progress = initialProgress;
    for (const solo of [true, true, true, true, false]) {
      progress = recordGame(progress, { day: '2026-12-18', slug: 'chess', solo, won: true });
    }
    expect(totals(progress)).toEqual({
      played: 5,
      wins: 4,
      solo: 4,
      favorite: 'chess',
      xp: 110,
      level: 2,
      rate: 100,
    });
  });

  it('exposes only the display name to friends and tolerates older guests', () => {
    expect(profileName({})).toBe('Player');
    expect(profileName({ [profileKey]: '{' })).toBe('Player');
    expect(profileName({ [profileKey]: JSON.stringify({ name: '  Maya  ', country: 'Nepal' }) })).toBe(
      'Maya',
    );
  });
});

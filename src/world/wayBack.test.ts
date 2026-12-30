import { describe, expect, it, vi } from 'vitest';
vi.mock('expo-router', () => ({}));
import { existsSync } from 'node:fs';
import { worldBelow, worldNames } from './wayBack';

const under = (...names: string[]) => worldBelow(names.map((name) => ({ name })), names.length - 1);

describe('leaving a game', () => {
  it('returns to the world you were in, past the game list and the game page', () => {
    expect(under('index', 'kathmandu', 'catalog', 'game/[slug]', 'play/ludo')).toEqual({ place: 'Kathmandu', close: 3 });
    expect(under('index', 'kathmandu', 'rosie', 'play/ludo')).toEqual({ place: 'Rosie', close: 1 });
    expect(under('index', 'catalog', 'casino')).toEqual({ place: 'Chautari', close: 2 });
  });
  it('finds nothing when the game was opened from a link', () => {
    expect(under('play/ludo')).toBeUndefined();
  });
  it('names only real screens', () => {
    for (const name of Object.keys(worldNames)) expect(existsSync(`app/${name}.tsx`) || existsSync(`app/${name}/index.tsx`), name).toBe(true);
  });
});

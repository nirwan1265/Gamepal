import { afterEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ currentState: 'active', addEventListener: vi.fn(() => ({ remove: vi.fn() })) }));
vi.mock('react-native', () => ({ AppState: state }));
import { runMatchClock } from './matchClock';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  state.currentState = 'active';
});

it('replays a suspended clock in bounded batches and stops when disposed', () => {
  vi.useFakeTimers();
  let frame = () => {};
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => { frame = callback; return 1; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const tick = vi.fn();
  const stop = runMatchClock(tick);
  vi.setSystemTime(Date.now() + 10000);
  state.currentState = 'background';
  frame();
  vi.advanceTimersByTime(5);
  const batches = tick.mock.calls.map(([seconds]) => seconds as number);
  expect(Math.max(...batches)).toBeLessThanOrEqual(3);
  expect(batches.reduce((a,b) => a+b, 0)).toBeCloseTo(10, 1);
  expect(tick.mock.calls.every(([,away]) => away)).toBe(true);
  stop();
  tick.mockClear();
  vi.advanceTimersByTime(2000);
  expect(tick).not.toHaveBeenCalled();
});

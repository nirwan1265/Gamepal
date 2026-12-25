import { AppState } from 'react-native';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

function hidden() {
  return typeof document === 'undefined'
    ? AppState.currentState === 'background' || AppState.currentState === 'inactive'
    : document.hidden;
}

function subscribe(listener: () => void) {
  const sub = AppState.addEventListener('change', listener);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', listener);
  return () => {
    sub.remove();
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', listener);
  };
}

export function useMatchHidden() {
  return useSyncExternalStore(subscribe, hidden, () => false);
}

// Keep time against the wall clock. A suspended process can resume with many
// seconds owed. Yield between batches so returning to a match stays responsive.
export function runMatchClock(tick: (seconds: number, away: boolean) => void) {
  let last = Date.now();
  let backlog = 0;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout>;
  let stopped = false;
  function cancel() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  }
  function pump() {
    if (stopped) return;
    cancel();
    const now = Date.now();
    const delta = Math.max(0, now - last) / 1000;
    last = now;
    backlog += delta;
    const batch = Math.min(3, backlog);
    const away = hidden();
    tick(batch, away || backlog > .5);
    if (stopped) return;
    backlog -= batch;
    if (backlog > .01 || away) timer = setTimeout(pump, backlog > .01 ? 0 : 250);
    else frame = requestAnimationFrame(pump);
  }
  const unsubscribe = subscribe(pump);
  if (hidden()) timer = setTimeout(pump, 0);
  else frame = requestAnimationFrame(pump);
  return () => {
    stopped = true;
    cancel();
    unsubscribe();
  };
}

// Keep the time owed to consecutive computer actions. A human turn or an
// explicit pause ends the sequence, so the next bot gets its usual delay.
export function useComputerTimer(enabled: boolean) {
  const due = useRef(0);
  useEffect(() => {
    if (!enabled) due.current = 0;
  }, [enabled]);
  return useCallback((act: () => void, delay: number) => {
    const now = Date.now();
    const deadline = (due.current || now) + delay;
    return setTimeout(() => {
      due.current = Date.now() - deadline > 150 ? deadline : 0;
      act();
    }, Math.max(0, deadline - now));
  }, []);
}

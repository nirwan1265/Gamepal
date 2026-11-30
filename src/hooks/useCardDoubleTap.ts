import { useRef } from 'react';

const DOUBLE_TAP_MS = 320;

export function useCardDoubleTap() {
  const lastTap = useRef<{ id: string; turn: object; time: number } | undefined>(undefined);

  function reset() {
    lastTap.current = undefined;
  }

  function isDoubleTap(id: string, turn: object) {
    const time = performance.now();
    const previous = lastTap.current;
    if (previous?.id === id && previous.turn === turn && time - previous.time <= DOUBLE_TAP_MS) {
      reset();
      return true;
    }
    lastTap.current = { id, turn, time };
    return false;
  }

  return { isDoubleTap, reset };
}

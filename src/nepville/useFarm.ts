// The player's farm on screen: the clock, and moves that wait their turn to be saved.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWallet } from '../arcade/WalletProvider';
import { newFarm, type Farm, type FarmAction } from './farm';

type Waiting = { action: FarmAction; done: (saved: boolean) => void };
export function useFarm() {
  const { wallet, farm: save, ready, busy, failed } = useWallet();
  const [starter] = useState(newFarm);
  const waiting = useRef<Waiting[]>([]);
  const working = useRef(false);
  const latest = useRef(save);
  latest.current = save;
  // Quick taps queue up: each move starts from the farm that the last one left.
  const next = useCallback(async () => {
    if (working.current) return;
    const move = waiting.current.shift();
    if (!move) return;
    working.current = true;
    const saved = await latest.current(move.action);
    move.done(saved);
    // Let the saved farm reach this hook before the next move.
    setTimeout(() => {
      working.current = false;
      void next();
    }, 0);
  }, []);
  const move = useCallback(
    (action: FarmAction) =>
      new Promise<boolean>((done) => {
        waiting.current.push({ action, done });
        void next();
      }),
    [next],
  );
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);
  const farm: Farm = wallet.farm ?? starter;
  return { farm, coins: wallet.coins, move, now, ready, busy, failed };
}

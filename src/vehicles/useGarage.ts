// Your current bike, in any world. It belongs to the wallet; each world decides when you are on it.
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useWallet } from '../arcade/WalletProvider';
import { currentRide, rides } from './garage';

export function useGarage() {
  const { wallet } = useWallet();
  const [ticked, tick] = useState(Date.now);
  const now = Math.max(ticked, Date.now());
  const all = rides(wallet, now),
    mine = currentRide(wallet, now);
  // Rentals count down and end by themselves; bought bikes need no clock.
  const counting = all.some((r) => r.expires !== undefined);
  useEffect(() => {
    if (!counting) return;
    const refresh = () => tick(Date.now());
    const timer = setInterval(refresh, 1000);
    const wake = AppState.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      wake.remove();
    };
  }, [counting]);
  return { mine, rides: all, now };
}

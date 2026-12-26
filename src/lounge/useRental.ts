import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useWallet } from '../arcade/WalletProvider';
import { activeRental } from './rentals';

// The rental belongs to the wallet. Each outdoor scene controls its own riding pose.
export function useRental() {
  const { wallet } = useWallet();
  const [now, tick] = useState(Date.now);
  const time = Math.max(now, Date.now());
  const rental = activeRental(wallet, time);
  const minutes = rental ? Math.ceil((rental.expires - time) / 60000) : 0;
  useEffect(() => {
    if (!rental) return;
    const refresh = () => tick(Date.now());
    const timer = setInterval(refresh, 1000);
    const wake = AppState.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      wake.remove();
    };
  }, [rental]);
  return { rental, remaining: Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm' };
}

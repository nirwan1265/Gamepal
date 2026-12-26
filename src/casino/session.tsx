import { createContext, useContext, useState, type ReactNode } from 'react';
import { rules } from './round';

const Casino = createContext<{ balance: number; setBalance: (value: number) => void } | null>(null);
// The house stack belongs to this visit, separate from both wallet and match ledgers.
export function CasinoVisit({ children }: { children: ReactNode }) {
  const [balance, setBalance] = useState<number>(rules.start);
  return <Casino.Provider value={{ balance, setBalance }}>{children}</Casino.Provider>;
}
export function useCasino() {
  const visit = useContext(Casino);
  if (!visit) throw Error('Missing casino visit');
  return visit;
}

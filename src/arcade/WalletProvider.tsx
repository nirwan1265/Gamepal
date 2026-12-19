import { useProgress } from './ProgressProvider';
import { useSaveStore } from '@/src/account/AccountProvider';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { equip, withRewards, initialWallet, readWallet, type SkinId } from './shop';

const key = 'gamepal.wallet.v1';
const WalletContext = createContext({
  wallet: initialWallet, ready: false, busy: false, failed: false, select: (_id: SkinId) => {},
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const storage = useSaveStore();
  const { data, ready: progressReady } = useProgress();
  const [savedWallet, setWallet] = useState(initialWallet);
  const wallet = withRewards(savedWallet, data.questCash);
  const [loaded, setReady] = useState(false);
  const ready = loaded && progressReady;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const saving = useRef(false);
  useEffect(() => {
    let mounted = true;
    storage.getItem(key).then(readWallet).then(saved => {
      if (mounted) { setWallet(saved); setReady(true); }
    }).catch(() => { if (mounted) setFailed(true); });
    return () => { mounted = false; };
  }, []);

  async function select(id: SkinId) {
    if (!ready || saving.current) return;
    const next = equip(wallet, id);
    if (next === wallet) return;
    saving.current = true;
    setBusy(true);
    try {
      await storage.setItem(key, JSON.stringify(next));
      setWallet(next);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <WalletContext.Provider value={{ wallet, ready, busy, failed, select }}>{children}</WalletContext.Provider>;
}
export const useWallet = () => useContext(WalletContext);

import { changeChips, type ChipAction } from '../casino/exchange';
import { farmMove, type FarmAction } from '../nepville/farm';
import { buyVehicle, cancelRental, chooseRide, rentVehicle, type Vehicle } from '../vehicles/garage';
import type { RodAction } from '../lounge/fishing';
import { useProgress } from './ProgressProvider';
import { useSaveStore } from '@/src/account/AccountProvider';
import type { ItemName } from '../pasal/catalog';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { buyItem, earnCoins, spendCoins, fishingWallet, villagePurchase, defaults, dealerTip, type Gear, exchangeStars, type Currency, type Wallet, equip, withRewards, initialWallet, readWallet, type SkinId } from './shop';

const key = 'gamepal.wallet.v1';
const WalletContext = createContext({
  farm: async (_action:FarmAction)=>false,
  saveChips: async (_action:ChipAction)=>false,
  cancelRide: async (_model:Vehicle)=>false,
  rent: async (_model:Vehicle)=>false,
  buyRide: async (_model:Vehicle)=>false,
  pickRide: async (_model:Vehicle)=>false,
  fish: async (_action:RodAction):Promise<boolean>=>false,
  visit: async (_kind:'tea'|'blessing'):Promise<number|'already'|null>=>null,
  tip: async (): Promise<false | 'thanks' | 'bonus'> => false,
  buy: async (_name: ItemName) => false,
  spend: async (_coins: number) => false,
  earn: async (_coins: number) => false,
  gear: defaults, wear: async (_change: Partial<Gear>) => false,
  wallet: initialWallet, exchange: async (_currency: Currency, _stars: number) => false, ready: false, busy: false, failed: false, select: (_id: SkinId) => {},
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const storage = useSaveStore();
  const { data, credit, saveFailed, ready: progressReady } = useProgress();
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

  useEffect(() => {
    if (ready && wallet.purchasedStars) credit(wallet.purchasedStars);
  }, [ready, credit, wallet.purchasedStars]);

  async function save(next: Wallet) {
    if (!ready || saving.current || next === wallet) return false;
    saving.current = true;
    setBusy(true);
    try {
      await storage.setItem(key, JSON.stringify(next));
      setWallet(next);
      setFailed(false);
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  async function tip(): Promise<false | 'thanks' | 'bonus'> {
    const next = dealerTip(wallet);
    if (!await save(next)) return false;
    return next.coins > wallet.coins ? 'bonus' : 'thanks';
  }
  async function visit(kind:'tea'|'blessing'){
    const next=villagePurchase(wallet,kind);
    if(kind==='blessing' && next===wallet)return 'already' as const;
    if(!await save(next))return null;
    return next.coins-wallet.coins;
  }
  const saveChips=(action:ChipAction)=>save(changeChips(wallet,action));
  const farm=(action:FarmAction)=>save(farmMove(wallet,action,Date.now()));
  const cancelRide=(model:Vehicle)=>save(cancelRental(wallet,model,Date.now()));
  const rent=(model:Vehicle)=>save(rentVehicle(wallet,model,Date.now()));
  const buyRide=(model:Vehicle)=>save(buyVehicle(wallet,model,Date.now()));
  const pickRide=(model:Vehicle)=>save(chooseRide(wallet,model,Date.now()));
  const fish=(action:RodAction)=>save(fishingWallet(wallet,action,Date.now(),Math.random));
  const gear = wallet.gear ?? defaults;
  const wear = (change: Partial<Gear>) => save({ ...wallet, gear: { ...gear, ...change } });
  const select = (id: SkinId) => save(equip(wallet, id));
  const buy = (name: ItemName) => save(buyItem(wallet, name));
  const spend = (coins: number) => save(spendCoins(wallet, coins));
  const earn = (coins: number) => save(earnCoins(wallet, coins));
  const exchange = async (currency: Currency, stars: number) =>
    !saveFailed && save(exchangeStars(wallet, currency, stars));
  return <WalletContext.Provider value={{ wallet, buy, spend, earn, gear, wear, ready, busy, failed, select, exchange, tip, visit, fish, farm, rent, cancelRide, buyRide, pickRide, saveChips }}>{children}</WalletContext.Provider>;
}
export const useWallet = () => useContext(WalletContext);

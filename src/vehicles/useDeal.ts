// Renting, buying and choosing one bike: what the buttons say and what they do. The bike shop and
// the bike button's panel both use this, so prices and rules always match.
import { useWallet } from '../arcade/WalletProvider';
import { bikeShops, inTheWay, timeLeft, vehicles, type Vehicle } from './garage';
import { useGarage } from './useGarage';

const coins = (n: number) => n.toLocaleString('en-US') + ' coins';

export function useDeal(model: Vehicle) {
  const { wallet, ready, busy, rent, buyRide, cancelRide, pickRide } = useWallet();
  const { mine, rides, now } = useGarage();
  const v = vehicles[model],
    held = rides.find((r) => r.model === model),
    owned = !!held && held.expires === undefined,
    other = held ? undefined : inTheWay(wallet, model, now),
    idle = ready && !busy;
  const short = (cost: number) => (wallet.coins < cost ? 'Need ' + coins(cost - wallet.coins) + ' more' : '');
  return {
    held,
    owned,
    current: mine?.model === model,
    status: held ? timeLeft(held, now) : 'Rent ' + v.rent + ' · Buy ' + v.price.toLocaleString('en-US'),
    shop: bikeShops[v.shop],
    rent: {
      label: other ? 'End your ' + vehicles[other.model].name + ' rental first' : short(v.rent) || 'Rent 6 hours · ' + coins(v.rent),
      ok: idle && !held && !other && !short(v.rent),
      go: () => rent(model),
    },
    buy: { label: short(v.price) || 'Buy · ' + coins(v.price), ok: idle && !owned && !short(v.price), go: () => buyRide(model) },
    /** Give a rental back early. */
    end: { ok: idle && !!held && !owned, go: () => cancelRide(model) },
    /** Make this the bike you ride. True when it already is. */
    pick: async () => mine?.model === model || (await pickRide(model)),
  };
}

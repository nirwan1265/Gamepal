// What a clothes or jewellery shop sells and what its buttons do: try on, buy, wear, take off.
import { useWallet } from '../arcade/WalletProvider';
import type { Look } from '../character/catalog';
import { currencyOf, garmentNames, item, jewelKind, jewelSlot, priceLabel, setHats, type GarmentName, type ItemName, type ShoeName } from './catalog';
import type { Clothing, Display } from './room';
import { action, type ShopFloor, type Wares } from './StoreScreen';

export function useClothes(_target: Display | undefined, { look, wear, say }: ShopFloor): Wares {
  const account = useWallet();
  const owned = (name: ItemName) => (account.wallet.wardrobe ?? []).includes(name);
  const worn = (name: ItemName) => look?.special === name || look?.shoes === name || look?.jewel === name || look?.earJewel === name || look?.wristJewel === name;
  function wearItem(name: ItemName) {
    if (!look) return;
    if ((garmentNames as string[]).includes(name)) wear({ ...look, special: name as GarmentName, ...(setHats[name as GarmentName] as Partial<Look> | undefined) }, 'Wearing ' + name);
    else if (jewelKind(name)) wear({ ...look, [jewelSlot[jewelKind(name)!]]: name } as Look, 'Wearing ' + name);
    else wear({ ...look, shoes: name as ShoeName }, 'Wearing ' + name);
  }
  function takeOff(name: ItemName) {
    if (!look) return;
    if (look.special === name) wear({ ...look, special: 'None' }, 'Back to your studio outfit');
    else if (look.shoes === name) wear({ ...look, shoes: 'Default' }, 'Back to your studio shoes');
    else if (jewelKind(name)) wear({ ...look, [jewelSlot[jewelKind(name)!]]: 'None' } as Look, 'Took off ' + name);
  }
  async function buy(name: ItemName) {
    const purse = currencyOf(name),
      short = item(name).price - account.wallet[purse];
    if (short > 0) say('You need ' + short.toLocaleString('en-US') + ' more ' + purse + '.');
    else if (await account.buy(name)) {
      say('Dhanyabad! ' + name + ' is yours.');
      wearItem(name);
    } else say('Could not complete the purchase.');
  }
  return {
    kicker: (d) => {
      const { kind, name } = d as Clothing;
      return kind === 'jewel' ? (jewelKind(name) ?? '').toUpperCase() + ' · GAMEPAL JEWELLERY' : (kind === 'shoe' ? 'SHOES · ' : 'SPECIAL SET · ') + item(name).who.toUpperCase();
    },
    name: (d) => d.name,
    detail: (d) => item((d as Clothing).name).detail,
    status: (d) => {
      const { name } = d as Clothing;
      return worn(name) ? 'WEARING' : owned(name) ? 'OWNED' : priceLabel(name).toUpperCase();
    },
    tryOn: { on: 'Try on', off: 'Display', hint: 'Try it on your avatar' },
    buttons: (d) => {
      const { name } = d as Clothing;
      if (!owned(name)) return action('Buy · ' + priceLabel(name), () => buy(name), true, undefined, !account.ready || account.busy);
      return worn(name) ? action('Take off', () => takeOff(name)) : action('Wear', () => wearItem(name), true);
    },
  };
}

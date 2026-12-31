import { StoreScreen } from '@/src/pasal/StoreScreen';
import { useClothes } from '@/src/pasal/useClothes';
import { jewelleryStore } from '@/src/pasal/jewellery';

export default function GamepalJewellery() {
  return <StoreScreen store={jewelleryStore} useWares={useClothes} />;
}

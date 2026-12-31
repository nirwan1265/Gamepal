import { StoreScreen } from '@/src/pasal/StoreScreen';
import { useClothes } from '@/src/pasal/useClothes';
import { pahiranStore } from '@/src/pasal/room';

export default function Pahiran() {
  return <StoreScreen store={pahiranStore} useWares={useClothes} />;
}

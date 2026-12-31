import { StoreScreen } from '@/src/pasal/StoreScreen';
import { useClothes } from '@/src/pasal/useClothes';
import { gamepalStore } from '@/src/pasal/gamepal';

export default function GamepalClothing() {
  return <StoreScreen store={gamepalStore} useWares={useClothes} />;
}

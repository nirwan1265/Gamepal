import { pangraStore } from '@/src/pasal/pangra';
import { StoreScreen } from '@/src/pasal/StoreScreen';
import { useBikes } from '@/src/pasal/useBikes';

export default function Pangra() {
  return <StoreScreen store={pangraStore} useWares={useBikes} />;
}

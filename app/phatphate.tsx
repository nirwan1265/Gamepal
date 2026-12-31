import { phatphateStore } from '@/src/pasal/phatphate';
import { StoreScreen } from '@/src/pasal/StoreScreen';
import { useBikes } from '@/src/pasal/useBikes';

export default function Phatphate() {
  return <StoreScreen store={phatphateStore} useWares={useBikes} />;
}

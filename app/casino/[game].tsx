import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { floor } from '@/src/casino/floor';
import { Salon } from '@/src/casino/Salon';
import { SlotMachine } from '@/src/casino/SlotMachine';

export default function CasinoGame() {
  const { game, station } = useLocalSearchParams<{ game: string; station?: string }>();
  const router = useRouter();
  const seat = station === undefined ? floor.find((s) => s.game === game) : floor[Number(station)];
  if (!seat?.game || seat.game !== game) return <Redirect href="/casino" />;
  const Screen = seat.game === 'slot' ? SlotMachine : Salon;
  return <Screen key={floor.indexOf(seat)} station={seat} leave={() => router.dismissTo('/casino')} />;
}

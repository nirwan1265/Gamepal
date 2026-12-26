import { Stack } from 'expo-router';
import { CasinoVisit } from '@/src/casino/session';

export default function CasinoLayout() {
  return (
    <CasinoVisit>
      <Stack
        screenOptions={{
          headerShown: false,
          orientation: 'landscape',
          contentStyle: { backgroundColor: '#100c1c' },
        }}
      />
    </CasinoVisit>
  );
}

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#17261F' },
          headerTintColor: '#FFF8EA',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: '#F4ECDD' },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="game/[slug]" options={{ title: 'How to play' }} />
        <Stack.Screen name="play/marriage" options={{ title: 'Marriage table' }} />
        <Stack.Screen name="play/flash" options={{ title: 'Flash table' }} />
        <Stack.Screen name="play/kitti" options={{ title: 'Kitti table' }} />
        <Stack.Screen name="play/call-break" options={{ title: 'Call Break table' }} />
        <Stack.Screen name="play/joker" options={{ title: 'Joker table' }} />
        <Stack.Screen name="play/in-between" options={{ title: 'In Between table' }} />
        <Stack.Screen name="play/ludo" options={{ title: 'Ludo board' }} />
        <Stack.Screen name="play/baghchal" options={{ title: 'Baghchal' }} />
        <Stack.Screen name="play/carrom" options={{ title: 'Carrom board' }} />
        <Stack.Screen name="play/snakes-and-ladders" options={{ title: 'Snakes & Ladders' }} />
      </Stack>
    </>
  );
}

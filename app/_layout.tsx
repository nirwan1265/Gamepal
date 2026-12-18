import { useFonts } from 'expo-font';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one';
import { ProgressProvider } from '@/src/arcade/ProgressProvider';
import { Stack, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { GameFeedback } from '@/src/components/GameFeedback';
import { TableSceneryProvider } from '@/src/components/TableScenery';
import { AvatarProvider } from '@/src/components/AvatarProfile';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Lilita: LilitaOne_400Regular });
  if (!loaded && !error) return null;
  return <GameFeedback><TableSceneryProvider><AvatarProvider><ProgressProvider><GameStack /></ProgressProvider></AvatarProvider></TableSceneryProvider></GameFeedback>;
}

function GameStack() {
  const router = useRouter();
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#211A54' },
          headerTintColor: '#FFF8EA',
          headerTitleStyle: { fontWeight: '700' },
          headerRight: () => <Pressable accessibilityRole="button" accessibilityLabel="Game settings" onPress={() => router.push('/settings')} style={styles.settings}><Text style={styles.label}>Settings</Text></Pressable>,
          contentStyle: { backgroundColor: '#EEF2FF' },
        }}
      >
        <Stack.Screen name="settings" options={{ title: 'Settings', headerRight: () => null }} />
        <Stack.Screen name="play/dhumbal" options={{ title: 'Dhumbal' }} />
        <Stack.Screen name="play/jutpatti" options={{ title: 'Joot Paati' }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="game/[slug]" options={{ headerShown: false }} />
        <Stack.Screen name="play/marriage" options={{ title: 'Marriage table' }} />
        <Stack.Screen name="play/flash" options={{ title: 'Flash table' }} />
        <Stack.Screen name="play/kitti" options={{ title: 'Kitti table' }} />
        <Stack.Screen name="play/call-break" options={{ title: 'Call Break table' }} />
        <Stack.Screen name="play/twenty-nine" options={{ title: '29' }} />
        <Stack.Screen name="play/joker" options={{ title: 'Joker table' }} />
        <Stack.Screen name="play/in-between" options={{ title: 'In Between table' }} />
        <Stack.Screen name="play/ludo" options={{ title: 'Ludo board' }} />
        <Stack.Screen name="play/baghchal" options={{ title: 'Baghchal' }} />
        <Stack.Screen name="play/chess" options={{ title: 'Chess' }} />
        <Stack.Screen name="play/carrom" options={{ title: 'Carrom board' }} />
        <Stack.Screen name="play/snakes-and-ladders" options={{ title: 'Snakes & Ladders' }} />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  settings: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  label: { color: '#FFF8EA', fontWeight: '700' },
});

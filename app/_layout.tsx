import { AccountProvider } from '@/src/account/AccountProvider';
import { WalletProvider } from '@/src/arcade/WalletProvider';
import { FriendsProvider } from '@/src/phone/FriendsProvider';
import { Coach } from '@/src/tutorial/Coach';
import { TutorialProvider } from '@/src/tutorial/TutorialProvider';
import { useFonts } from 'expo-font';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one';
import { ProgressProvider } from '@/src/arcade/ProgressProvider';
import { Stack, useRouter } from 'expo-router';
import { Dimensions, Pressable, StyleSheet, Text } from 'react-native';
import { GameFeedback } from '@/src/components/GameFeedback';
import { TableSceneryProvider } from '@/src/components/TableScenery';
import { AvatarProvider } from '@/src/components/AvatarProfile';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Lilita: LilitaOne_400Regular });
  if (!loaded && !error) return null;
  return <GameFeedback><AccountProvider><TableSceneryProvider><AvatarProvider><ProgressProvider><WalletProvider><FriendsProvider><TutorialProvider><GameStack /></TutorialProvider></FriendsProvider></WalletProvider></ProgressProvider></AvatarProvider></TableSceneryProvider></AccountProvider></GameFeedback>;
}

// Use the short edge so rotating a phone never changes its device category.
const screen = Dimensions.get('screen');
const boardOrientation = Math.min(screen.width, screen.height) >= 600 ? 'default' : 'portrait_up';

function GameStack() {
  const router = useRouter();
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          orientation: 'landscape',
          headerStyle: { backgroundColor: '#211A54' },
          headerTintColor: '#FFF8EA',
          headerTitleStyle: { fontWeight: '700' },
          headerRight: () => <Pressable accessibilityRole="button" accessibilityLabel="Game settings" onPress={() => router.push('/settings')} style={styles.settings}><Text style={styles.label}>Settings</Text></Pressable>,
          contentStyle: { backgroundColor: '#EEF2FF' },
        }}
      >
        <Stack.Screen name="catalog" options={{ headerShown: false }} />
        <Stack.Screen name="nepville" options={{ headerShown: false }} />
        <Stack.Screen name="casino" options={{ headerShown: false }} />
        <Stack.Screen name="showroom" options={{ headerShown: false }} />
        <Stack.Screen name="pahiran" options={{ headerShown: false }} />
        <Stack.Screen name="pangra" options={{ headerShown: false }} />
        <Stack.Screen name="phatphate" options={{ headerShown: false }} />
        <Stack.Screen name="gamepal" options={{ headerShown: false }} />
        <Stack.Screen name="jewellery" options={{ headerShown: false }} />
        <Stack.Screen name="rosie" options={{ headerShown: false }} />
        <Stack.Screen name="play/darts" options={{ headerShown: false }} />
        <Stack.Screen name="play/cue" options={{ headerShown: false }} />
        <Stack.Screen name="kathmandu" options={{ headerShown: false }} />
        <Stack.Screen name="lounge" options={{ headerShown: false }} />
        <Stack.Screen name="character" options={{ headerShown: false, orientation: 'default' }} />
        <Stack.Screen name="profile" options={{ title: 'Player profile', headerRight: () => null, orientation: 'default' }} />
        <Stack.Screen name="delete-account" options={{ title: 'Delete account', headerRight: () => null, orientation: 'default' }} />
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
        <Stack.Screen name="play/table-tennis" options={{headerShown:false}} />
        <Stack.Screen name="play/football" options={{ headerShown: false }} />
        <Stack.Screen name="play/volleyball" options={{ headerShown: false }} />
        <Stack.Screen name="play/ludo" options={{ orientation: boardOrientation, title: 'Ludo board' }} />
        <Stack.Screen name="play/baghchal" options={{ orientation: boardOrientation, title: 'Baghchal' }} />
        <Stack.Screen name="play/chess" options={{ orientation: boardOrientation, title: 'Chess' }} />
        <Stack.Screen name="play/carrom" options={{ orientation: boardOrientation, title: 'Carrom board' }} />
        <Stack.Screen name="play/snakes-and-ladders" options={{ orientation: boardOrientation, title: 'Snakes & Ladders' }} />
      </Stack>
      <Coach />
    </>
  );
}

const styles = StyleSheet.create({
  settings: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  label: { color: '#FFF8EA', fontWeight: '700' },
});

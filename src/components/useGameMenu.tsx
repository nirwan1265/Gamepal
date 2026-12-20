import { games } from '../data/games';
import { usePathname, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import GameSettings from './GameSettings';
import { TableAction } from './TableAction';

type Panel = 'settings' | 'quit';

export function useGameMenu(active: boolean) {
  const slug = usePathname().split('/').pop();
  const kind = games.find(game => game.slug === slug)?.kind;
  const navigation = useNavigation();
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>();
  const [leaving, setLeaving] = useState(false);
  const pendingBack = useRef<() => void>(undefined);
  const close = useCallback(() => {
    pendingBack.current = undefined;
    setPanel(undefined);
  }, []);
  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);
  const back = useCallback(() => {
    if (active) setPanel('quit');
    else leave();
  }, [active, leave]);
  const settings = useCallback(() => {
    if (active) setPanel('settings');
    else router.push({ pathname: '/settings', params: { game: slug } });
  }, [active, router, slug]);

  const disablePrevention = usePreventRemove(active && !leaving, ({ repeat }) => {
    if (panel) return close();
    pendingBack.current = repeat;
    setPanel('quit');
  });
  function confirm() {
    if (leaving) return;
    setLeaving(true);
    setPanel(undefined);
    if (pendingBack.current) pendingBack.current();
    else {
      disablePrevention();
      leave();
    }
  }

  const headerLeft = useCallback(() => <TableAction iconOnly icon="‹" label="Back" hint="Back to games" onPress={back} />, [back]);
  const headerRight = useCallback(() => <TableAction iconOnly icon={'⚙\uFE0E'} label="Settings" hint="Game settings" onPress={settings} />, [settings]);
  useLayoutEffect(() => {
    navigation.setOptions({ headerBackVisible: false, headerLeft, headerRight });
  }, [navigation, headerLeft, headerRight]);

  // A directly launched Android game may have no previous route to remove.
  useLayoutEffect(() => {
    if (!active) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!navigation.isFocused()) return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [active, back, navigation]);

  function dialog(extras?: ReactNode) {
    if (!active || !panel) return null;
    return <Modal transparent animationType="fade" onRequestClose={close}
      supportedOrientations={['portrait', 'landscape-left', 'landscape-right']}>
      {panel === 'settings' ? <SafeAreaView style={s.page}>
        <View style={s.bar}>
          <Text accessibilityRole="header" style={s.title}>Settings</Text>
          <TableAction label="Close" onPress={close} />
        </View>
        <GameSettings kind={kind}>
          <Pressable accessibilityRole="button" style={[s.button, s.quit]} onPress={back}>
            <Text style={s.label}>Quit game</Text>
          </Pressable>
          {extras}
        </GameSettings>
      </SafeAreaView> : <View style={s.scrim}>
        <View style={s.prompt} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={s.title}>Are you sure you want to quit?</Text>
          <View style={s.row}>
            <Pressable accessibilityRole="button" style={[s.button, s.choice]} onPress={close}><Text style={s.label}>No</Text></Pressable>
            <Pressable accessibilityRole="button" style={[s.button, s.choice, s.quit]} onPress={confirm}><Text style={s.label}>Yes</Text></Pressable>
          </View>
        </View>
      </View>}
    </Modal>;
  }

  return { paused: !!panel, close, dialog, tools: <>{headerLeft()}{headerRight()}</> };
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#EEF2FF' },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 6 },
  scrim: { flex: 1, backgroundColor: '#100D30AB', alignItems: 'center', justifyContent: 'center', padding: 16 },
  prompt: { width: '100%', maxWidth: 390, padding: 22, gap: 20, backgroundColor: '#FFF9EC', borderRadius: 24, borderWidth: 3, borderColor: '#FFCA52' },
  title: { fontSize: 22, fontWeight: '900', textAlign: 'center', color: '#211A54' },
  row: { flexDirection: 'row', gap: 12 },
  button: { minHeight: 48, padding: 12, borderRadius: 14, backgroundColor: '#423EA5', justifyContent: 'center', alignItems: 'center' },
  choice: { flex: 1 },
  quit: { backgroundColor: '#A42C42' },
  label: { color: 'white', fontWeight: '900', fontSize: 17 },
});

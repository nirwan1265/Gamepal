import Svg, { Path, Rect } from 'react-native-svg';
import { games } from '../data/games';
import { useLocalSearchParams, usePathname, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useLayoutEffect, useState, type ReactNode } from 'react';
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
  const casino = useLocalSearchParams<{ from?: string }>().from === 'casino';
  const [panel, setPanel] = useState<Panel>();
  const [leaving, setLeaving] = useState(false);
  const close = useCallback(() => setPanel(undefined), []);
  const back = useCallback(() => setPanel('quit'), []);
  const settings = useCallback(() => {
    if (active) setPanel('settings');
    else router.push({ pathname: '/settings', params: { game: slug } });
  }, [active, router, slug]);

  const disablePrevention = usePreventRemove(active && !leaving, () => {
    if (panel) return close();
    back();
  });
  function confirm() {
    if (leaving) return;
    setLeaving(true);
    close();
    disablePrevention();
    router.dismissTo(casino ? '/casino' : '/');
  }

  const headerLeft = useCallback(() => <HomeButton request={active ? back : undefined} />, [active, back]);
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
      </SafeAreaView> : <QuitPrompt casino={casino} close={close} confirm={confirm} />}
    </Modal>;
  }

  return { requestHome: active ? back : undefined, paused: !!panel, close, dialog, tools: <>{headerLeft()}{headerRight()}</> };
}

function QuitPrompt({ close, confirm, casino }: { casino: boolean; close: () => void; confirm: () => void }) {
  return <View style={s.scrim}>
        <View style={s.prompt} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={s.title}>{casino ? 'Return to the casino floor?' : 'Quit and return home?'}</Text>
          <View style={s.row}>
            <Pressable accessibilityRole="button" style={[s.button, s.choice]} onPress={close}><Text style={s.label}>Keep playing</Text></Pressable>
            <Pressable accessibilityRole="button" style={[s.button, s.choice, s.quit]} onPress={confirm}><Text style={s.label}>{casino ? 'Leave table' : 'Go home'}</Text></Pressable>
          </View>
        </View>
      </View>;
}

export function HomeButton({ request }: { request?: () => void }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const casino = useLocalSearchParams<{ from?: string }>().from === 'casino';
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Home" onPress={request ?? (() => setOpen(true))}
      style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={44} height={44} viewBox="0 0 44 44">
        <Rect x={2} y={3} width={40} height={39} rx={13} fill="#31214d" stroke="#ffc957" strokeWidth={2}/>
        <Path d="M10 21L22 11L34 21V33Q34 35 32 35H12Q10 35 10 33Z" fill="#ffc764" stroke="#522b25" strokeWidth={2}/>
        <Path d="M5 21L21 7Q22 6 23 7L39 21L35 25L22 14L9 25Z" fill="#ec6348" stroke="#572b30" strokeWidth={2}/>
        <Path d="M10 18L22 8L34 18" fill="none" stroke="#ffb467" strokeWidth={2}/>
        <Rect x={18} y={23} width={8} height={12} rx={3} fill="#49385c"/>
        <Path d="M8 36H36" stroke="#ffe5a0" strokeWidth={2}/>
      </Svg>
    </Pressable>
    {open && <Modal transparent animationType="fade" onRequestClose={() => setOpen(false)}
      supportedOrientations={['portrait', 'landscape-left', 'landscape-right']}>
      <QuitPrompt casino={casino} close={() => setOpen(false)} confirm={() => { setOpen(false); router.dismissTo(casino ? '/casino' : '/'); }} />
    </Modal>}
  </>;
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

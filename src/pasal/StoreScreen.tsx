import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { useRouter, useIsFocused, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Platform, Pressable, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSaveStore } from '@/src/account/AccountProvider';
import { characterKey, readLook, type Look } from '@/src/character/catalog';
import { useIndoor } from '@/src/lounge/IndoorControls';
import { CameraLock } from '@/src/components/CameraLock';
import { Stick } from '@/src/components/sports/Stick';
import { useJoystick } from '@/src/hooks/useJoystick';
import type { Display, Store } from '@/src/pasal/room';
import { pahiran, type Pose } from '@/src/pasal/renderer';

/** The shop's button. */
export function action(label: string, onPress: () => void, active = false, hint?: string, disabled = false) {
  return (
    <Pressable
      accessibilityLabel={hint ?? label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, active && s.active, disabled && { opacity: 0.45 }, pressed && { opacity: 0.65 }]}
    >
      <Text style={[s.text, active && { color: '#2a1a0e' }]}>{label}</Text>
    </Pressable>
  );
}
/** What a shop's goods can do to the player and the screen. */
export type ShopFloor = {
  look?: Look;
  /** Change what the avatar wears, save it and say so. */
  wear: (next: Look, message: string) => void;
  say: (message: string) => void;
  leave: () => void;
};
/** What a shop sells: words for each display and its buttons. See useClothes and useBikes. */
export type Wares = {
  kicker: (d: Display) => string;
  name: (d: Display) => string;
  detail: (d: Display) => string;
  /** Price, or that you have it. */
  status: (d: Display) => string;
  tryOn: { on: string; off: string; hint: string };
  extra?: (d: Display) => React.ReactNode;
  buttons: (d: Display) => React.ReactNode;
};

/** The street outside each shop, for when it was opened from a link. */
const streets: Record<string, Href> = { 'Durbar Marg': '/kathmandu?arrival=mall', Ason: '/kathmandu?arrival=phatphate' };

/** A walk-in shop: walk around, look closely, try, buy. `useWares` says what is for sale. */
export function StoreScreen({ store, useWares }: { store: Store; useWares: (target: Display | undefined, floor: ShopFloor) => Wares }) {
  const { clear, displays, keeper, nearest, spawn } = store;
  const router = useRouter(),
    focused = useIsFocused(),
    saves = useSaveStore(),
    [left] = useJoystick();
  const [gl, setGL] = useState<GL>(),
    [ready, setReady] = useState(false),
    [failed, fail] = useState(false);
  const [focus, select] = useState(-1),
    [near, setNear] = useState(-1),
    [greeting, setGreeting] = useState(false),
    [trying, setTrying] = useState(false),
    [notice, setNotice] = useState('');
  const [look, setLook] = useState<Look>();
  const { width, height } = useWindowDimensions();
  const compact = width < 740;
  const pos = useRef<Pose>({ ...spawn, angle: 0, tilt: 0.2, stride: 0, focus: -1, trying: false, zoom: 1 });
  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(streets[store.exit.to] ?? '/lounge');
  }, [router, store]);
  const indoor = useIndoor(pos, 0.2, { place: store.title, places: { label: store.title, open: () => inspect(0) }, exit: store.exit, leave });
  const scene = useRef<ReturnType<typeof pahiran>>(undefined);
  const wearing = useRef<Look | undefined>(undefined);
  wearing.current = look;
  const paused = useRef(false);
  paused.current = indoor.busy;
  const view = useRef({ angle: 0, tilt: 0.2 }),
    axis = useRef({ x: 0, z: 0, fast: false }),
    drag = useRef({ x: 0, y: 0 });
  const move = useCallback((x: number, z: number, fast = false) => {
    axis.current = { x, z, fast };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 3600);
    return () => clearTimeout(t);
  }, [notice]);
  function inspect(i: number) {
    const p = pos.current;
    if (p.focus < 0) view.current = { angle: p.angle, tilt: p.tilt };
    Object.assign(p, i >= 0 ? { angle: displays[i].kind === 'jewel' ? 0.25 : 0.35, tilt: displays[i].kind === 'shoe' ? 0.35 : displays[i].kind === 'bike' ? 0.16 : displays[i].kind === 'jewel' ? 0.14 : 0.08 } : view.current, {
      focus: i,
      zoom: 1,
      trying: false,
    });
    setTrying(false);
    move(0, 0);
    select(i);
  }
  function tryOn(on: boolean) {
    pos.current.trying = on;
    pos.current.tilt = on ? 0.08 : displays[focus]?.kind === 'shoe' ? 0.35 : 0.08;
    setTrying(on);
  }
  async function wear(next: Look, message: string) {
    try {
      await saves.setItem(characterKey, JSON.stringify(next));
      setLook(next);
      scene.current?.dress(next);
      setNotice(message);
    } catch {
      setNotice('Could not save your look.');
    }
  }
  // On a phone held sideways the card covers half the picture.
  const narrow = width < 560;
  const short = height < 500 && width > height;
  pos.current.aside = short ? 1.15 : 0;
  const wares = useWares(displays[focus], { look, wear, say: setNotice, leave });
  useEffect(() => {
    if (!gl || !focused) return;
    let live = true,
      frame = 0,
      last = 0,
      nearestShown = -1,
      greeted = false,
      lastDraw = -Infinity;
    let previous: Pose | undefined;
    const held = new Set<string>();
    function reset() {
      held.clear();
      move(0, 0);
    }
    function key(e: KeyboardEvent) {
      if (!['KeyA', 'KeyW', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'ShiftLeft', 'ShiftRight'].includes(e.code)) return;
      e.preventDefault();
      if (e.type === 'keydown') held.add(e.code);
      else held.delete(e.code);
    }
    function loop(ms: number) {
      const sc = scene.current;
      if (!live || !sc) return;
      const p = pos.current,
        dt = Math.min(0.07, (ms - last) / 1000);
      last = ms;
      if (paused.current) reset();
      else if (p.focus < 0) {
        const down = (a: string, b: string) => Number(held.has(a) || held.has(b));
        const x = axis.current.x + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
        const z = axis.current.z + down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp');
        indoor.step(x, z, dt, axis.current.fast || down('ShiftLeft', 'ShiftRight') ? 6.6 : 4.2, clear);
        const next = nearest(p.x, p.z);
        if (next !== nearestShown) {
          nearestShown = next;
          setNear(next);
        }
        const atCounter = Math.hypot(p.x - keeper.x, p.z - keeper.z - 1.4) < 1.9;
        if (atCounter !== greeted) {
          greeted = atCounter;
          setGreeting(atCounter);
        }
      } else held.clear();
      if (
        !previous ||
        indoor.capture.current ||
        p.emote ||
        previous.emote ||
        (p.trying && displays[p.focus]?.kind === 'bike') || // wheels turning
        ms - lastDraw > 500 ||
        (['x', 'z', 'stride', 'angle', 'tilt', 'focus', 'zoom', 'trying', 'aside', 'bike', 'distanceScale'] as const).some((k) => p[k] !== previous![k])
      ) {
        sc.render(p, wearing.current!);
        indoor.captureFrame(gl!);
        previous = { ...p };
        lastDraw = ms;
      }
      frame = requestAnimationFrame(loop);
    }
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', key);
      window.addEventListener('keyup', key);
      window.addEventListener('blur', reset);
    }
    saves
      .getItem(characterKey)
      .catch(() => null)
      .then((raw) => {
        if (!live) return;
        try {
          const saved = readLook(raw);
          setLook(saved);
          wearing.current = saved;
          scene.current = pahiran(gl, saved, store);
          loop(0);
          setReady(true);
        } catch (error) {
          console.warn(store.title, error);
          fail(true);
        }
      });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      scene.current?.dispose();
      scene.current = undefined;
      reset();
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', key);
        window.removeEventListener('keyup', key);
        window.removeEventListener('blur', reset);
      }
    };
  }, [gl, focused, saves, move]);

  const target = displays[focus];
  const title = (
    <View style={[s.card, { flexShrink: narrow ? 0 : 1 }]} pointerEvents="none">
      <Text style={s.gold}>{target ? wares.kicker(target) : store.kicker}</Text>
      <Text style={s.name}>{target ? wares.name(target) : store.title}</Text>
    </View>
  );
  return (
    <View style={s.root}>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={setGL} />
      <View
        style={StyleSheet.absoluteFill}
        accessibilityLabel="Drag to look around"
        onStartShouldSetResponder={() => true}
        onResponderTerminate={indoor.release}
        onResponderRelease={indoor.release}
        onResponderGrant={({ nativeEvent: e }) => {
          indoor.lock.dragging.current = true;
          drag.current = { x: e.pageX, y: e.pageY };
        }}
        onResponderMove={({ nativeEvent: e }) => {
          const p = pos.current;
          p.angle -= (e.pageX - drag.current.x) * 0.007;
          p.tilt = Math.max(target ? -0.06 : -0.1, Math.min(target ? 0.79 : 0.58, p.tilt + (e.pageY - drag.current.y) * 0.005));
          drag.current = { x: e.pageX, y: e.pageY };
        }}
      />
      {!target && !paused.current && indoor.camera}
      <SafeAreaView style={s.content} pointerEvents="box-none">
        <View style={{ width: '100%', gap: 7 }} pointerEvents="box-none">
          {!target && indoor.top(!compact && title, width - 24)}
          <View style={[s.row, narrow && { flexWrap: 'wrap' }, !compact && !target && { justifyContent: 'flex-end' }]} pointerEvents="box-none">
            {(target || compact) && title}
            <View style={s.controls}>
              {target ? (
                <>
                  {action('−', () => (pos.current.zoom = Math.max(0.68, pos.current.zoom - 0.14)), false, 'Zoom out')}
                  {action('+', () => (pos.current.zoom = Math.min(2, pos.current.zoom + 0.14)), false, 'Zoom in')}
                  {action(trying ? wares.tryOn.off : wares.tryOn.on, () => tryOn(!trying), trying, trying ? 'Show the display' : wares.tryOn.hint)}
                  {action('Walk', () => inspect(-1), true)}
                </>
              ) : (
                ready && action('Browse', () => inspect(near >= 0 ? near : 0))
              )}
              {action('Exit', leave)}
            </View>
          </View>
        </View>
        {!ready && <Text style={s.text}>{failed ? 'Unable to open the shop.' : 'Opening ' + store.title + '…'}</Text>}
        {!!notice && (
          <Text accessibilityLiveRegion="polite" style={[s.card, s.text]}>
            {notice}
          </Text>
        )}
        {target ? (
          <View style={[s.row, { alignItems: 'flex-end' }]}>
            <View style={[s.card, { flexShrink: 1, maxWidth: short ? 390 : 420 }]}>
              <Text style={s.gold}>{wares.status(target)}</Text>
              <Text style={s.text}>{wares.detail(target)}</Text>
              {wares.extra?.(target)}
              <View style={[s.controls, { marginTop: 6, flexWrap: 'wrap' }]}>{wares.buttons(target)}</View>
            </View>
            <View style={s.controls}>
              {action('‹', () => inspect((focus + displays.length - 1) % displays.length), false, 'Previous item')}
              <Text style={[s.text, { backgroundColor: '#1a120ce0', borderRadius: 10, padding: 6 }]}>
                {focus + 1} / {displays.length}
              </Text>
              {action('›', () => inspect((focus + 1) % displays.length), true, 'Next item')}
            </View>
          </View>
        ) : (
          <View style={[s.row, { alignItems: 'flex-end' }, left && { flexDirection: 'row-reverse' }]} pointerEvents="box-none">
            <View style={{ gap: 6, flexShrink: 1 }}>
              {greeting ? (
                <View style={s.card}>
                  <Text style={s.gold}>{store.keeperName}</Text>
                  <Text style={s.text}>{store.greeting}</Text>
                  {action('Show me the collection', () => inspect(0), true)}
                </View>
              ) : indoor.byExit ? (
                action('Exit to ' + store.exit.to, leave, true)
              ) : near >= 0 ? (
                <View style={s.card}>
                  <Text style={s.gold}>{wares.status(displays[near])}</Text>
                  {action('Look at ' + wares.name(displays[near]), () => inspect(near), true)}
                </View>
              ) : (
                <Text pointerEvents="none" style={[s.card, s.text]}>
                  {store.hint}
                </Text>
              )}
              {ready && indoor.controls()}
            </View>
            <View>
              <CameraLock {...indoor.lock} />
              <Stick size={88} disabled={paused.current || !ready || !focused} onMove={move} />
            </View>
          </View>
        )}
        {indoor.overlay}
      </SafeAreaView>
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a120c' },
  content: { flex: 1, justifyContent: 'space-between', margin: 12, alignItems: 'center' },
  row: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  button: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#c9965a',
    borderWidth: 1,
    borderRadius: 14,
    backgroundColor: '#24170eed',
  },
  active: { backgroundColor: '#f2c98a', borderColor: '#ffe2b0' },
  card: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#1d140ce8', borderRadius: 14, gap: 2 },
  name: { color: '#fff8ee', fontSize: 19, fontWeight: '700' },
  text: { color: '#fff8ee', fontSize: 14, fontWeight: '700' },
  gold: { color: '#f2c98a', letterSpacing: 2, fontWeight: '800', fontSize: 11 },
});

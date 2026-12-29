import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { useRouter, useIsFocused } from 'expo-router';
import { useCallback, useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Platform, Pressable, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSaveStore } from '@/src/account/AccountProvider';
import { characterKey, readLook } from '@/src/character/catalog';
import { Shop } from '@/src/arcade/ShopModal';
import { WorldHeader } from '@/src/lounge/Dusk';
import { useIndoor } from '@/src/lounge/IndoorControls';
import { CameraLock } from '@/src/components/CameraLock';
import { Stick } from '@/src/components/sports/Stick';
import { useJoystick } from '@/src/hooks/useJoystick';
import { ui } from '@/src/casino/controls';
import { assistantAt, lineup, levels, type Level, clear, atLift, nearby } from '@/src/showroom/gallery';
import { showroom, type Pose } from '@/src/showroom/renderer';

function action(label: string, onPress: () => void, active = false, hint?: string) {
  return (
    <Pressable
      accessibilityLabel={hint ?? label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.button, active && s.active, pressed && { opacity: 0.65 }]}
    >
      <Text style={[s.text, active && { color: '#17151b' }]}>{label}</Text>
    </Pressable>
  );
}
export default function Showroom() {
  const router = useRouter(),
    focused = useIsFocused(),
    store = useSaveStore(),
    [left] = useJoystick();
  const [gl, setGL] = useState<GL>(),
    [ready, setReady] = useState(false),
    [failed, fail] = useState(false);
  const [focus, select] = useState(-1),
    [near, setNear] = useState(-1),
    [seller, setSeller] = useState(-1);
  const { width } = useWindowDimensions();
  const compact = width < 740;
  const [shop, showShop] = useState(false);
  const pos = useRef<Pose>({
    x: 0,
    z: -0.39,
    yaw: Math.PI,
    angle: 0,
    tilt: 0.17,
    stride: 0,
    focus: -1,
    level: 0,
    interior: false,
    zoom: 1,
  });
  const indoor = useIndoor(pos, 0.17, 'Showroom');
  const [lift, showLift] = useState(false);
  const [level, setLevel] = useState<Level>(0),
    [interior, setInterior] = useState(false);
  const first = lineup.findIndex((item) => item.level === level),
    count = lineup.filter((item) => item.level === level).length;
  const noun = level === 0 ? 'outfit' : level === 3 ? 'watch' : 'vehicle';
  const tag = level === 0 ? 'FREE TRY-ON' : level === 3 ? 'ON DISPLAY' : 'FOR SALE';
  const paused = useRef(false);
  paused.current = shop || lift || !!indoor.overlay;
  function arrive(upstairs: Level) {
    Object.assign(pos.current, {
      level: upstairs,
      interior: false,
      x: 0,
      z: -0.39,
      yaw: Math.PI,
      angle: 0,
      tilt: 0.17,
      stride: 0,
      focus: -1,
    });
    setLevel(upstairs);
    setInterior(false);
    select(-1);
    setNear(-1);
    setSeller(-1);
    move(0, 0);
    showLift(false);
  }
  const view = useRef({ angle: 0, tilt: 0.17 }),
    axis = useRef({ x: 0, z: 0 }),
    drag = useRef({ x: 0, y: 0 });
  const move = useCallback((x: number, z: number) => {
    axis.current = { x, z };
  }, []);
  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/kathmandu', params: { arrival: 'mall' } });
  }, [router]);
  function inspect(i: number, inside = false) {
    const p = pos.current;
    if (p.focus < 0) view.current = { angle: p.angle, tilt: p.tilt };
    const target = lineup[i];
    const front = target?.level === 0 || target?.level === 3;
    setInterior(inside);
    p.interior = inside;
    Object.assign(
      p,
      target
        ? { angle: inside || front ? 0 : 0.105, tilt: inside ? 0.32 : front ? 0.035 : 0.182 }
        : view.current,
      {
        focus: i,
        zoom: 1,
      },
    );
    move(0, 0);
    select(i);
  }
  useEffect(() => {
    if (!gl || !focused) return;
    let live = true,
      frame = 0,
      last = 0,
      nearest = -1,
      attendant = -1;
    let scene: ReturnType<typeof showroom> | undefined;
    let lastDraw = -Infinity;
    let previous: Pose | undefined;
    const held = new Set<string>();
    function reset() {
      held.clear();
      move(0, 0);
    }
    function key(e: KeyboardEvent) {
      if (
        !['KeyA', 'KeyW', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(e.code)
      )
        return;
      e.preventDefault();
      if (e.type === 'keydown') held.add(e.code);
      else held.delete(e.code);
    }
    function loop(ms: number) {
      if (!live || !scene) return;
      const p = pos.current,
        dt = Math.min(0.07, (ms - last) / 1000);
      last = ms;
      if (paused.current) reset();
      else if (p.focus < 0) {
        const down = (a: string, b: string) => Number(held.has(a) || held.has(b));
        const x = axis.current.x + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
        const z = axis.current.z + down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp');
        indoor.step(x, z, dt, 4.7, (x, z) => clear(x, z, p.level));
        if (atLift(p.x, p.z)) {
          reset();
          p.z = 2;
          showLift(true);
        }
        const person = assistantAt(p.x, p.z);
        if (person !== attendant) {
          attendant = person;
          setSeller(person);
        }
        const next = nearby(p.x, p.z, p.level);
        if (next !== nearest) {
          nearest = next;
          setNear(next);
        }
      } else held.clear();
      // The gallery is still between gestures. Keep polling for movement and
      // redraw periodically to cover viewport and app visibility changes.
      if (
        !previous ||
        indoor.capture.current ||
        p.level !== previous.level ||
        p.interior !== previous.interior ||
        p.bike !== previous.bike ||
        p.distanceScale !== previous.distanceScale ||
        p.emote ||
        previous.emote ||
        ms - lastDraw > 500 ||
        p.x !== previous.x ||
        p.z !== previous.z ||
        p.stride !== previous.stride ||
        p.angle !== previous.angle ||
        p.tilt !== previous.tilt ||
        p.focus !== previous.focus ||
        p.zoom !== previous.zoom
      ) {
        scene.render(p);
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
    store
      .getItem(characterKey)
      .catch(() => null)
      .then((raw) => {
        if (!live) return;
        try {
          scene = showroom(gl, readLook(raw));
          loop(0);
          setReady(true);
        } catch (error) {
          console.warn('Showroom', error);
          fail(true);
        }
      });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      scene?.dispose();
      reset();
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', key);
        window.removeEventListener('keyup', key);
        window.removeEventListener('blur', reset);
      }
    };
  }, [gl, focused, store, move]);
  const model = lineup[focus];
  const title = (
    <View style={[s.card, { flexShrink: 1 }]} pointerEvents="none">
      <Text style={s.gold}>{model ? model.type.toUpperCase() : 'DURBAR MALL'}</Text>
      <Text style={s.name}>{model ? model.name : levels[level]}</Text>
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
          p.tilt = Math.max(
            model ? -0.06 : -0.1,
            Math.min(model ? 0.79 : 0.58, p.tilt + (e.pageY - drag.current.y) * 0.005),
          );
          drag.current = { x: e.pageX, y: e.pageY };
        }}
      />
      {!model && !paused.current && indoor.camera}
      <SafeAreaView style={s.content} pointerEvents="box-none">
        <View style={{ width: '100%', gap: 7 }} pointerEvents="box-none">
          {!model && (
            <WorldHeader width={width - 24} openShop={() => showShop(true)} openPhone={indoor.openPhone}>
              {!compact && title}
            </WorldHeader>
          )}
          <View
            style={[s.row, !compact && !model && { justifyContent: 'flex-end' }]}
            pointerEvents="box-none"
          >
            {(model || compact) && title}
            <View style={s.controls}>
              {model ? (
                <>
                  {action(
                    '−',
                    () => (pos.current.zoom = Math.max(0.68, pos.current.zoom - 0.14)),
                    false,
                    'Zoom out',
                  )}
                  {action(
                    '+',
                    () => (pos.current.zoom = Math.min(2, pos.current.zoom + 0.14)),
                    false,
                    'Zoom in',
                  )}
                  {level === 1 && action(interior ? 'Exterior' : 'Interior', () => inspect(focus, !interior))}
                  {action('Walk', () => inspect(-1), true)}
                </>
              ) : (
                ready && (
                  <>
                    {action(level === 0 ? 'Try on' : 'Browse', () => inspect(first))}
                    {action('Elevator', () => showLift(true), true)}
                  </>
                )
              )}
              {action('Exit', leave)}
            </View>
          </View>
        </View>
        {!ready && (
          <Text style={s.text}>{failed ? 'Unable to open the gallery.' : 'Opening the gallery…'}</Text>
        )}
        {model ? (
          <View style={s.row}>
            <View style={s.card}>
              <Text style={s.gold}>{tag}</Text>
              <Text style={s.name}>{model.price.toLocaleString('en-US')} cash</Text>
            </View>
            {!compact && <Text style={s.text}>{interior ? 'Drag to look' : 'Drag to rotate'}</Text>}
            <View style={s.controls}>
              {action(
                '‹',
                () => inspect(first + ((focus - first + count - 1) % count)),
                false,
                'Previous ' + noun,
              )}
              <Text style={[s.text, { backgroundColor: '#100f19da', borderRadius: 10, padding: 6 }]}>
                {focus - first + 1} / {count}
              </Text>
              {action('›', () => inspect(first + ((focus - first + 1) % count)), true, 'Next ' + noun)}
            </View>
          </View>
        ) : (
          <View
            style={[s.row, { alignItems: 'flex-end' }, left && { flexDirection: 'row-reverse' }]}
            pointerEvents="box-none"
          >
            <View style={{ gap: 6 }}>
              {seller >= 0 ? (
                <View style={s.card}>
                  <Text style={s.gold}>
                    {['RECEPTION', 'AARAV', 'MIRA', 'DEV'][seller]} ·{' '}
                    {['STYLING', 'MOTOR CARS', 'MOTORCYCLES', 'WATCHES'][level]}
                  </Text>
                  {seller === 0
                    ? action('Choose a floor', () => showLift(true), true)
                    : action(
                        level === 0 ? 'Start a fitting' : 'Show me the collection',
                        () => inspect(near >= 0 ? near : first),
                        true,
                      )}
                </View>
              ) : near >= 0 ? (
                <View style={s.card}>
                  <Text style={s.gold}>
                    {tag} · {lineup[near].price.toLocaleString('en-US')} cash
                  </Text>
                  {action(
                    (level === 0 ? 'Try on ' : 'Inspect ') + lineup[near].name,
                    () => inspect(near),
                    true,
                  )}
                </View>
              ) : (
                <Text pointerEvents="none" style={[s.card, s.text]}>
                  Walk up to {level === 0 ? 'an' : 'a'} {noun} · Drag to look
                </Text>
              )}
              {ready && indoor.controls('Gallery floors', () => showLift(true))}
            </View>
            <View>
              <CameraLock {...indoor.lock} />
              <Stick size={88} disabled={paused.current || !ready || !focused} onMove={move} />
            </View>
          </View>
        )}
        {shop && <Shop initial="games" close={() => showShop(false)} />}
        {indoor.overlay}
        {lift && (
          <View style={ui.cover}>
            <View
              accessibilityViewIsModal
              style={[s.card, { maxWidth: '96%', gap: 8, borderColor: '#a18866', borderWidth: 1 }]}
            >
              <View style={s.row}>
                <Text style={s.name}>Elevator</Text>
                {action('Close', () => showLift(false))}
              </View>
              <Text style={s.gold}>DURBAR MALL · {levels[level]}</Text>
              <View style={[s.controls, { flexWrap: 'wrap' }]}>
                {levels.map((label, i) => (
                  <View key={label}>{action(label, () => arrive(i as Level), level === i)}</View>
                ))}
              </View>
              {action('Exit to Durbar Marg', leave)}
            </View>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#090a10' },
  content: { flex: 1, justifyContent: 'space-between', margin: 12, alignItems: 'center' },
  row: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  button: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#a18866',
    borderWidth: 1,
    borderRadius: 14,
    backgroundColor: '#100f19ed',
  },
  active: { backgroundColor: '#f8d798', borderColor: '#ffebbd' },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#0e0d15e8',
    borderRadius: 14,
    gap: 2,
  },
  name: { color: '#fffaf1', fontSize: 19, fontWeight: '700' },
  text: { color: '#fffaf1', fontSize: 14, fontWeight: '700' },
  gold: { color: '#edc690', letterSpacing: 2, fontWeight: '800', fontSize: 11 },
});

import { minimumStack } from '@/src/casino/round';
import { Desk } from '@/src/casino/Desk';
import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { useIsFocused, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSaveStore } from '@/src/account/AccountProvider';
import { WorldHeader } from '@/src/lounge/Dusk';
import { Shop } from '@/src/arcade/ShopModal';
import { useProgress } from '@/src/arcade/ProgressProvider';
import { characterKey, readLook } from '@/src/character/catalog';
import { useIndoor } from '@/src/lounge/IndoorControls';
import { CameraLock } from '@/src/components/CameraLock';
import { Stick } from '@/src/components/sports/Stick';
import { useJoystick } from '@/src/hooks/useJoystick';
import {
  approach,
  floor,
  clear,
  leavingCasino,
  drinks,
  groups,
  nearby,
  skyBar,
  prizeView,
  spawn,
  cashier,
  reception,
  stationLabel,
  type Station,
} from '@/src/casino/floor';
import { casinoRenderer, type Walker } from '@/src/casino/renderer';
import { useCasino } from '@/src/casino/session';
import { FloorPlan } from '@/src/casino/FloorPlan';
import { Button, ui } from '@/src/casino/controls';

function Guide({
  onClose,
  visit,
  player,
}: {
  player: Walker;
  onClose: () => void;
  visit: (s?: Station | 'car') => void;
}) {
  const { width, height } = useWindowDimensions();
  const [tab, choose] = useState<Station['kind']>('Slots');
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  return (
    <View style={ui.cover}>
      <View accessibilityViewIsModal style={[ui.panel, { maxWidth: 1050, height: '100%' }]}>
        <View style={ui.head}>
          <Button title="Entrance" onPress={() => visit()} />
          {width > 540 && <Text style={ui.title}>Floor guide</Text>}
          <Button title="Prize car" onPress={() => visit('car')} />
          <Button title="Close" onPress={onClose} />
        </View>
        <View style={ui.row}>
          {(['Slots', 'Tables', 'Lobby', 'Electronic', 'Bar'] as const).map((k) => (
            <Button
              key={k}
              title={k}
              active={tab === k}
              onPress={() => {
                choose(k);
                list.current?.scrollTo({ y: 0, animated: false });
              }}
            />
          ))}
        </View>
        <Text style={ui.sub}>
          {tab === 'Bar' || tab === 'Lobby'
            ? 'Choose a counter to visit.'
            : 'Choose a number to move to a ' +
              (tab === 'Slots' || tab === 'Electronic' ? 'machine.' : 'table.')}
        </Text>
        <View style={{ flex: 1, flexDirection: 'row', gap: 10 }}>
          {width >= 780 && height >= 450 && (
            <View style={{ width: '31%', padding: 3, backgroundColor: '#120e1c', borderRadius: 14 }}>
              <FloorPlan kind={tab} player={player} />
            </View>
          )}
          <ScrollView style={{ flex: 1 }} ref={list} contentContainerStyle={{ gap: 7 }}>
            {groups
              .filter((g) => g[0].kind === tab)
              .map((row) => (
                <View
                  key={row[0].name}
                  style={[
                    ui.head,
                    { backgroundColor: '#3b203c', padding: 7, borderRadius: 13, flexWrap: 'wrap' },
                  ]}
                >
                  <Text style={[ui.text, { paddingLeft: 9 }]}>{row[0].name}</Text>
                  <View style={ui.row}>
                    {row.map((s) => (
                      <Button
                        key={s.number}
                        title={tab === 'Bar' || tab === 'Lobby' ? 'Visit' : String(s.number)}
                        label={stationLabel(s)}
                        onPress={() => visit(s)}
                      />
                    ))}
                  </View>
                </View>
              ))}
          </ScrollView>
        </View>
      </View>
    </View>
  );
}

const start: Walker = { ...spawn, angle: Math.PI, tilt: -0.063, yaw: 0, stride: 0 };
export default function Casino() {
  const router = useRouter(),
    focused = useIsFocused(),
    store = useSaveStore(),
    { walk } = useProgress();
  const [gl, setGL] = useState<GL>(),
    [error, fail] = useState(false),
    [ready, setReady] = useState(false);
  const [guide, showGuide] = useState(false),
    [near, setNear] = useState<Station>(),
    [active, join] = useState<Station>();
  const [shop, showShop] = useState(false);
  const inset = useSafeAreaInsets();
  const { balance } = useCasino();
  const [drink, serve] = useState(''),
    [service, offer] = useState(false),
    [left] = useJoystick(),
    { width } = useWindowDimensions();
  const room = width - inset.left - inset.right;
  const [seed] = useState(() => Math.floor(Math.random() * 10000));
  const pos = useRef({ ...start }),
    axis = useRef({ x: 0, z: 0, fast: false }),
    drag = useRef({ x: 0, y: 0 }),
    paused = useRef(false);
  const indoor = useIndoor(pos, start.tilt, 'Soltini Casino');
  paused.current = guide || !!active || shop || !!indoor.overlay;
  const move = useCallback((x: number, z: number, fast = false) => {
    axis.current = { x, z, fast };
  }, []);
  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/kathmandu', params: { arrival: 'soltini' } });
  }, [router]);
  const visit = (s?: Station | 'car') => {
    Object.assign(
      pos.current,
      start,
      s === 'car'
        ? prizeView
        : s
          ? { ...approach(s), angle: s.yaw, yaw: s.yaw + Math.PI, tilt: s.kind === 'Bar' ? 0.22 : 0.432 }
          : {},
    );
    setNear(s === 'car' ? undefined : s);
    showGuide(false);
  };
  useEffect(() => {
    if (!gl || !focused) return;
    let alive = true,
      scene: ReturnType<typeof casinoRenderer> | undefined,
      frame = 0,
      t = 0,
      last = 0,
      meters = 0;
    const keys = new Set<string>(),
      p = pos.current;
    const reset = () => {
      move(0, 0);
      keys.clear();
    };
    function key(e: KeyboardEvent) {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        ![
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowDown',
          'ArrowUp',
          'ArrowLeft',
          'ArrowRight',
          'ShiftLeft',
          'ShiftRight',
        ].includes(e.code)
      )
        return;
      if (e.type === 'keyup') keys.delete(e.code);
      else if (!paused.current) {
        e.preventDefault();
        keys.add(e.code);
      }
    }
    let lastStop: Station | undefined;
    let lastService: boolean | undefined;
    function loop(ms: number) {
      if (!alive || !scene) return;
      const dt = Math.min(0.065, (ms - last) / 1000);
      last = ms;
      frame = requestAnimationFrame(loop);
      if (paused.current) {
        reset();
        return;
      }
      t += dt;
      const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
      const x = axis.current.x + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
      const z = axis.current.z + held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp');
      const { delta, dz } = indoor.step(
        x,
        z,
        dt,
        axis.current.fast || held('ShiftLeft', 'ShiftRight') ? 6.8 : 3.6,
        clear,
      );
      if (leavingCasino(p, dz)) {
        reset();
        cancelAnimationFrame(frame);
        leave();
        return;
      }
      if (!p.bike) meters += delta;
      const here = nearby(p);
      if (here !== lastStop) {
        setNear(here);
        lastStop = here;
      }
      const available = scene.render(p, t);
      indoor.captureFrame(gl!);
      if (available !== lastService) offer(available);
      lastService = available;
    }
    const flush = () => {
      if (meters > 0) walk(meters);
      meters = 0;
    };
    const timer = setInterval(flush, 4000);
    const sub = AppState.addEventListener('change', reset);
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', key);
      window.addEventListener('keyup', key);
      window.addEventListener('blur', reset);
    }
    store
      .getItem(characterKey)
      .catch(() => null)
      .then((raw) => {
        if (!alive) return;
        try {
          scene = casinoRenderer(gl, readLook(raw), seed);
          loop(0);
          setReady(true);
        } catch (e) {
          console.warn('Soltini', e);
          fail(true);
        }
      });
    return () => {
      alive = false;
      reset();
      cancelAnimationFrame(frame);
      scene?.dispose();
      clearInterval(timer);
      flush();
      sub.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', key);
        window.removeEventListener('keyup', key);
        window.removeEventListener('blur', reset);
      }
    };
  }, [gl, focused, store, walk, move, seed, leave]);
  function enter(s: Station) {
    if (s.game && balance < minimumStack(s.game)) join(cashier);
    else if (s.game)
      router.push({
        pathname: '/casino/[game]',
        params: { game: s.game, station: String(floor.indexOf(s)) },
      });
    else join(s);
  }
  return (
    <View style={{ flex: 1, backgroundColor: '#170e23' }}>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={setGL} />
      <View
        style={StyleSheet.absoluteFill}
        accessibilityLabel="Drag to look around Soltini"
        onStartShouldSetResponder={() => true}
        onResponderTerminate={indoor.release}
        onResponderRelease={indoor.release}
        onResponderGrant={({ nativeEvent: e }) => {
          indoor.lock.dragging.current = true;
          drag.current = { x: e.pageX, y: e.pageY };
        }}
        onResponderMove={({ nativeEvent: e }) => {
          const p = pos.current;
          p.angle -= (e.pageX - drag.current.x) * 0.006;
          p.tilt = Math.max(-0.19, Math.min(0.81, p.tilt + (e.pageY - drag.current.y) * 0.004));
          drag.current = { x: e.pageX, y: e.pageY };
        }}
      />
      {!paused.current && indoor.camera}
      <SafeAreaView pointerEvents="box-none" style={{ flex: 1 }}>
        <View style={{ flex: 1, margin: 10 }} pointerEvents="box-none">
          {!paused.current && (
            <>
              <WorldHeader width={room} openShop={() => showShop(true)} openPhone={indoor.openPhone}>
                {room > 850 && (
                  <View style={ui.badge}>
                    <Text style={ui.text}>Soltini · {balance.toLocaleString('en-US')} play chips</Text>
                  </View>
                )}
              </WorldHeader>
              <View
                style={[ui.head, { marginTop: 7, justifyContent: room > 850 ? 'flex-end' : 'space-between' }]}
                pointerEvents="box-none"
              >
                {room <= 850 && (
                  <View style={ui.badge}>
                    <Text style={ui.text}>{balance.toLocaleString('en-US')} play chips</Text>
                  </View>
                )}
                <View style={ui.row}>
                  <Button title="Exchange" onPress={() => join(cashier)} />
                  <Button title="Floor guide" active onPress={() => showGuide(true)} />
                  <Button title="Exit" onPress={leave} />
                </View>
              </View>
              <View style={{ position: 'absolute', bottom: 0, ...(left ? { left: 0 } : { right: 0 }) }}>
                <CameraLock {...indoor.lock} />
                <Stick size={88} disabled={paused.current || !focused} onMove={move} />
              </View>
              <View
                style={{
                  position: 'absolute',
                  bottom: 2,
                  ...(left ? { right: 0 } : { left: 0 }),
                  maxWidth: width - 135,
                  gap: 5,
                }}
              >
                {drink ? (
                  <Button
                    title={drink + ' · Return glass'}
                    onPress={() => {
                      pos.current.drink = undefined;
                      serve('');
                    }}
                  />
                ) : service && near !== skyBar ? (
                  <Button title="Order from server" onPress={() => enter(skyBar)} />
                ) : null}
                {near ? (
                  <Button
                    active
                    title={
                      (near.kind === 'Bar' || near.kind === 'Lobby' ? 'Visit ' : 'Play ') + stationLabel(near)
                    }
                    onPress={() => enter(near)}
                  />
                ) : !drink && !service ? (
                  <View pointerEvents="none" style={ui.badge}>
                    <Text style={ui.sub}>
                      {error
                        ? '3D unavailable · Use Floor guide'
                        : !ready
                          ? 'Opening the floor…'
                          : 'Walk to a table or use Floor guide'}
                    </Text>
                  </View>
                ) : null}
                {ready && indoor.controls('Open floor map', () => showGuide(true))}
              </View>
            </>
          )}
          {indoor.overlay}
          {shop && <Shop initial="games" close={() => showShop(false)} />}
          {guide && <Guide player={pos.current} onClose={() => showGuide(false)} visit={visit} />}
          {active?.kind === 'Lobby' && (
            <Desk
              reception={active === reception}
              close={() => join(undefined)}
              guide={() => {
                join(undefined);
                showGuide(true);
              }}
              exchange={() => join(cashier)}
            />
          )}
          {active?.kind === 'Bar' && (
            <View style={ui.cover}>
              <View style={[ui.panel, { maxWidth: 460 }]}>
                <Text style={ui.title}>Sky Bar</Text>
                <Text style={ui.sub}>Complimentary drinks · Choose a glass</Text>
                <View style={ui.row}>
                  {drinks.map((d, i) => (
                    <Button
                      key={d}
                      title={d}
                      active={d === drink}
                      onPress={() => {
                        pos.current.drink = i;
                        serve(d);
                        join(undefined);
                      }}
                    />
                  ))}
                </View>
                <Button title="Back to floor" onPress={() => join(undefined)} />
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

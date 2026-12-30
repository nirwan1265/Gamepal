import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { useRouter, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stick } from '@/src/components/sports/Stick';
import { gait, type Steps } from '@/src/character/moves';
import { useJoystick } from '@/src/hooks/useJoystick';
import { useSaveStore } from '@/src/account/AccountProvider';
import { characterKey, readLook, type Look } from '@/src/character/catalog';
import {
  tables,
  exit as door,
  doorView,
  approach,
  entrance,
  nameOf,
  openFloor,
  nearStation,
  type Station,
  lanes,
  dartView,
} from '@/src/rosie/room';
import { roomRenderer } from '@/src/rosie/renderer';
import { Button, Panel, ui } from '@/src/rosie/controls';
import { atExit, throughExit } from '@/src/world/exitDoor';
import { useWorld } from '@/src/world/useWorld';

export default function Rosie() {
  const router = useRouter(),
    focused = useIsFocused(),
    [left] = useJoystick();
  const store = useSaveStore();
  const [look, setLook] = useState<Look>();
  const [byExit, setExit] = useState(false);
  const leave = useCallback(
    () => (router.canGoBack() ? router.back() : router.replace('/kathmandu?arrival=arch')),
    [router],
  );
  useEffect(() => {
    let live = true;
    store
      .getItem(characterKey)
      .catch(() => null)
      .then((raw) => {
        if (live) setLook(readLook(raw));
      });
    return () => {
      live = false;
    };
  }, [store]);
  const [gl, setGL] = useState<GL>(),
    [failed, fail] = useState(false),
    [near, setNear] = useState<Station>(),
    [menu, setMenu] = useState(false);
  const pos = useRef({ ...entrance }),
    axis = useRef({ x: 0, z: 0, fast: false }),
    start = useRef({ x: 0, y: 0, angle: 0, tilt: 0 });
  const facing = useRef(Math.PI);
  const steps = useRef<Steps>({ stride: 0 });
  const move = useCallback((x: number, z: number, fast = false) => {
    axis.current = { x, z, fast };
  }, []);
  const play = (t: Station) =>
    t.game === 'darts'
      ? router.push({ pathname: '/play/darts', params: { board: String(t.number) } })
      : router.push({ pathname: '/play/cue', params: { game: t.game, table: String(t.number) } });
  const renderer = useRef<ReturnType<typeof roomRenderer> | undefined>(undefined);
  useEffect(() => {
    if (!gl || !look) return;
    try {
      renderer.current = roomRenderer(gl, look);
    } catch {
      fail(true);
      return;
    }
    return () => {
      renderer.current?.dispose();
      renderer.current = undefined;
    };
  }, [gl, look]);
  useEffect(() => {
    if (!renderer.current || !gl || !focused || menu) return;
    const scene = renderer.current;
    const p = pos.current,
      keys = new Set<string>();
    let last = 0,
      frame = 0,
      drawn = -Infinity;
    let active = nearStation(p.x, p.z);
    let byDoor = atExit(door, p);
    const down = (e: KeyboardEvent) => {
      if (!e.altKey && !e.ctrlKey && !e.metaKey) keys.add(e.key.toLowerCase());
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const reset = () => {
      keys.clear();
      move(0, 0);
    };
    const tick = (ms: number) => {
      const dt = last ? Math.min((ms - last) / 1000, 0.06) : 0;
      last = ms;
      const key = (s: string) => Number(keys.has(s));
      p.angle += dt * 1.85 * (key('arrowleft') - key('arrowright'));
      const a = axis.current.x + key('d') - key('a'),
        b = axis.current.z + key('s') - key('w') + key('arrowdown') - key('arrowup');
      const speed = (dt * (axis.current.fast || keys.has('shift') ? 6.6 : 4.45)) / Math.max(1, Math.hypot(a, b)),
        c = Math.cos(p.angle),
        s = Math.sin(p.angle);
      const x = p.x + speed * (a * c + b * s),
        z = p.z + speed * (b * c - a * s);
      const oldX = p.x,
        oldZ = p.z;
      if (openFloor(x, p.z)) p.x = x;
      if (openFloor(p.x, z)) p.z = z;
      const next = nearStation(p.x, p.z);
      if (next !== active) {
        active = next;
        setNear(next);
      }
      if (throughExit(door, p)) {
        Object.assign(p, entrance);
        leave();
        return;
      }
      if (atExit(door, p) !== byDoor) {
        byDoor = !byDoor;
        setExit(byDoor);
      }
      const distance = Math.hypot(p.x - oldX, p.z - oldZ);
      gait(steps.current, distance, dt);
      if (distance > 0) {
        facing.current = Math.atan2(p.x - oldX, p.z - oldZ);
      }
      if (distance || ms - drawn >= 1000 / 30) {
        scene.draw(p, ms / 1000, facing.current, steps.current);
        drawn = ms;
      }
      frame = requestAnimationFrame(tick);
    };
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', down);
      window.addEventListener('keyup', up);
      window.addEventListener('blur', reset);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      reset();
      cancelAnimationFrame(frame);
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', down);
        window.removeEventListener('keyup', up);
        window.removeEventListener('blur', reset);
      }
    };
  }, [gl, look, focused, menu, move, leave]);
  function visit(q: typeof entrance) {
    Object.assign(pos.current, q);
    facing.current = q.angle + Math.PI;
    setNear(nearStation(q.x, q.z));
    setExit(atExit(door, q));
    setMenu(false);
  }
  const directory = menu || failed;
  // Shared top bar: profile, shop, phone, settings and game list.
  const world = useWorld({ place: 'Rosie' });
  return (
    <SafeAreaView style={ui.screen}>
      {!failed && <GLView onContextCreate={setGL} style={StyleSheet.absoluteFill} pointerEvents="none" />}
      <View
        style={StyleSheet.absoluteFill}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => {
          start.current = {
            x: e.nativeEvent.pageX,
            y: e.nativeEvent.pageY,
            angle: pos.current.angle,
            tilt: pos.current.tilt,
          };
        }}
        onResponderMove={(e) => {
          const a = start.current;
          pos.current.angle = a.angle + (e.nativeEvent.pageX - a.x) * 0.006;
          pos.current.tilt = Math.max(0.065, Math.min(0.9, a.tilt + (a.y - e.nativeEvent.pageY) * 0.004));
        }}
      />
      <View pointerEvents="box-none" style={{ flex: 1, padding: 10, justifyContent: 'space-between' }}>
        <View pointerEvents="box-none" style={{ gap: 8 }}>
          {world.top(
            <View style={{ backgroundColor: '#161015d9', borderRadius: 12, padding: 9 }}>
              <Text style={ui.eyebrow}>ROSIE</Text>
              <Text style={ui.bold}>Snooker · Pool · Darts</Text>
            </View>,
          )}
          <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Button title="‹ Jamal" onPress={leave} />
            <Button title="Tables" onPress={() => setMenu(true)} />
          </View>
        </View>
        <View
          style={{
            flexDirection: left ? 'row' : 'row-reverse',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 10,
          }}
        >
          <Stick size={94} onMove={move} disabled={!focused || directory || world.busy} />
          {byExit ? (
            <Button title="Exit to Jamal" active onPress={leave} />
          ) : near ? (
            <Button title={'Play ' + nameOf(near)} active onPress={() => play(near)} />
          ) : (
            <View
              pointerEvents="none"
              style={{ backgroundColor: '#19151bde', padding: 10, borderRadius: 13, flexShrink: 1 }}
            >
              <Text style={ui.bold}>Approach a table or dartboard</Text>
              <Text style={ui.text}>Drag to look around</Text>
            </View>
          )}
        </View>
      </View>
      {directory && (
        <Panel>
          <Text style={ui.eyebrow}>ROSIE / JAMAL</Text>
          <Text style={ui.title}>{failed ? 'Play a table' : 'Choose a game'}</Text>
          {failed && <Text style={ui.text}>The 3D room couldn’t load. Choose a table here.</Text>}
          {(['pool', 'snooker', 'darts'] as const).map((game) => (
            <View key={game} style={{ gap: 6 }}>
              <Text style={ui.bold}>
                {game === 'pool'
                  ? '8-ball pool'
                  : game === 'darts'
                    ? 'Darts · 1–3 left, 4–6 right'
                    : 'Snooker'}
              </Text>
              <View style={ui.row}>
                {[...tables, ...lanes]
                  .filter((t) => t.game === game)
                  .map((t) => (
                    <Button
                      key={t.number}
                      label={nameOf(t)}
                      title={String(t.number)}
                      active={near === t}
                      onPress={() => {
                        if (failed) {
                          play(t);
                          return;
                        }
                        visit(t.game === 'darts' ? dartView(t) : approach(t));
                      }}
                    />
                  ))}
              </View>
            </View>
          ))}
          <View style={ui.row}>
            {!failed && <Button title="Exit doors" onPress={() => visit(doorView)} />}
            {!failed && (
              <Button
                title="Bar"
                onPress={() => {
                  visit({ x: 0, z: -27, angle: 0, tilt: 0.18 });
                }}
              />
            )}
            <Button
              title={failed ? 'Leave' : 'Close'}
              onPress={() =>
                failed
                  ? router.canGoBack()
                    ? router.back()
                    : router.replace('/kathmandu?arrival=arch')
                  : setMenu(false)
              }
            />
          </View>
        </Panel>
      )}
      {world.overlays}
    </SafeAreaView>
  );
}

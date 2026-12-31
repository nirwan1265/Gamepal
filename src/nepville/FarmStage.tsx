// The 3D farm on screen: the camera, walking, and what a tap or a drag does.
// Drag moves the view, two fingers or the wheel zoom, and the buttons zoom, turn and come back.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSaveStore } from '../account/AccountProvider';
import { characterKey, readLook, type Look } from '../character/catalog';
import { gait } from '../character/moves';
import { Stick } from '../components/sports/Stick';
import { useJoystick } from '../hooks/useJoystick';
import { level, type Farm, type Thing } from './farm';
import { middle, sizeOf, tileAt, type Spot } from './grid';
import { aisleRoute, bubbleAt, farmCamera, groundAt, onScreen, plotUnder, thingAt, walkable, type Point } from './plot';
import { bubbleOf, farmRenderer, type Farmer, type Ghost } from './renderer';

type Props = {
  farm: Farm;
  paused: boolean;
  visiting: boolean;
  /** Sparks fly over these things when the number changes. */
  sparkle: { ids: number[]; no: number };
  selected?: number;
  ghost?: Ghost;
  moveGhost: (at: Spot) => void;
  /** Where the view is looking, for putting new things in sight. */
  centre: { current: Point };
  tapThing: (t: Thing) => void;
  tapLand: (plot: number) => void;
  tapGround: () => void;
  tapBus: () => void;
  fish: () => void;
};
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const keyboard = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight'];
const home = { x: -17.5, z: 0.5, angle: 0.5, tilt: 0.74, zoom: 1 };
const zooms = { near: 0.42, far: 2.3 };
/** Just inside the gate, on the path to the house. */
const doorstep = { x: -20.2, z: 3.25 };

export function FarmStage(props: Props) {
  const latest = useRef(props);
  latest.current = props;
  const store = useSaveStore(),
    focused = useIsFocused();
  const [gl, connect] = useState<GL>();
  const [look, setLook] = useState<Look>();
  const [failed, setFailed] = useState(false);
  const [leftHanded] = useJoystick();
  const inset = useSafeAreaInsets();
  const [size, resize] = useState({ width: 1, height: 1 });
  const viewport = useRef(size);
  viewport.current = size;

  const view = useRef({ ...home });
  const camera = useRef(farmCamera(home, home.angle, 17, home.tilt));
  const farmer = useRef<Farmer>({ x: -30.25, z: 3.8, yaw: Math.PI / 2, stride: 0, work: 0 });
  const route = useRef<Point[]>([]);
  const time = useRef(0);
  const reduced = useRef(false);
  const keys = useRef(new Set<string>());
  const stick = useRef({ x: 0, z: 0, fast: false });
  const [sprinting, setSprint] = useState(false);
  const steer = useCallback((x: number, z: number, fast = false) => {
    stick.current = { x, z, fast };
    setSprint(fast);
    if (x || z) route.current = [];
  }, []);

  useEffect(() => {
    let live = true;
    store.getItem(characterKey).catch(() => null).then((raw) => live && setLook(readLook(raw)));
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => (reduced.current = on));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => (reduced.current = on));
    return () => {
      live = false;
      sub.remove();
    };
  }, [store]);

  // Keyboard on the web. Held keys are let go when a panel opens or the app is left.
  useEffect(() => {
    const clear = () => {
      keys.current.clear();
      stick.current = { x: 0, z: 0, fast: false };
    };
    clear();
    if (props.paused || !focused) return;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || !keyboard.includes(e.code)) return;
      e.preventDefault();
      if (e.type === 'keyup') keys.current.delete(e.code);
      else {
        keys.current.add(e.code);
        route.current = [];
      }
    };
    const sub = AppState.addEventListener('change', clear);
    if (Platform.OS !== 'web') return () => sub.remove();
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    window.addEventListener('blur', clear);
    return () => {
      sub.remove();
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
      window.removeEventListener('blur', clear);
    };
  }, [props.paused, focused]);

  useEffect(() => {
    if (!gl || !look || !focused) return;
    let scene: ReturnType<typeof farmRenderer>;
    try {
      scene = farmRenderer(gl, look);
    } catch (error) {
      console.warn('Farm renderer unavailable', error);
      setFailed(true);
      return;
    }
    let frame = 0,
      last = 0,
      drawn = false,
      arrived = false,
      sparkled = latest.current.sparkle.no,
      clear = walkable(latest.current.farm),
      clearFor = latest.current.farm;
    let bursts: (Point & { y: number; age: number })[] = [];
    const p = farmer.current;
    const held = (a: string, b: string) => Number(keys.current.has(a) || keys.current.has(b));

    function tick(ms: number) {
      const dt = Math.min(0.06, (ms - last) * 0.001);
      last = ms;
      const { farm, paused, visiting, selected, ghost, sparkle } = latest.current;
      const v = view.current,
        { width, height } = viewport.current;
      if (clearFor !== farm) {
        clear = walkable(farm);
        clearFor = farm;
      }
      // Off the bus after five seconds, and in through the gate.
      if (!arrived && !paused && (time.current >= 5 || reduced.current)) {
        arrived = true;
        if (p.x < -28) route.current = [{ x: -27.2, z: 3.4 }, doorstep];
      }
      if (!clear(p.x, p.z) && arrived && !route.current.length) stepFree(p, clear);
      if (!paused) walk(dt, clear);
      p.work = 0;
      if (!paused && !reduced.current) time.current += dt;
      if (sparkle.no !== sparkled) {
        sparkled = sparkle.no;
        bursts = farm.things.filter((t) => sparkle.ids.includes(t.id)).slice(0, 16).map((t) => ({ ...middle(t.kind, t), y: 0.4, age: 0 }));
      }
      bursts = bursts.filter((b) => (b.age += dt) < 0.7);
      const distance = 17 * v.zoom * clamp((1.04 * height) / width, 1, 1.5);
      latest.current.centre.current = { x: v.x, z: v.z };
      camera.current = farmCamera(v, v.angle, distance, v.tilt);
      if (!paused || !drawn || ghost) {
        scene.draw({ camera: camera.current, farmer: p, farm, now: Date.now(), time: reduced.current ? 0 : time.current, visiting, selected, ghost, bursts: reduced.current ? [] : bursts });
        drawn = true;
      }
      frame = requestAnimationFrame(tick);
    }
    function walk(dt: number, free: typeof clear) {
      const v = view.current,
        axis = stick.current;
      let dx = axis.x + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'),
        dz = axis.z + held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp');
      const [c, s] = [Math.cos(v.angle), Math.sin(v.angle)];
      const steering = !!(dx || dz);
      [dx, dz] = [dx * c + dz * s, -dx * s + dz * c];
      const goal = route.current[0];
      let travel = (goal || axis.fast || held('ShiftLeft', 'ShiftRight') ? 6.6 : 4) * dt;
      if (goal) {
        const d = Math.hypot(goal.x - p.x, goal.z - p.z);
        if (d < 0.04) route.current.shift();
        else {
          travel = Math.min(d, travel);
          [dx, dz] = [(goal.x - p.x) / d, (goal.z - p.z) / d];
        }
      }
      const step = travel / Math.max(1, Math.hypot(dx, dz));
      const from = { x: p.x, z: p.z };
      if (free(p.x + dx * step, p.z)) p.x += dx * step;
      if (free(p.x, p.z + dz * step)) p.z += dz * step;
      const moved = Math.hypot(p.x - from.x, p.z - from.z);
      if (moved) p.yaw = Math.atan2(dx, dz);
      else if (goal && route.current[0] === goal) route.current = [];
      gait(p, moved, dt);
      // The view goes along with the stick and the keys, but not with a tapped walk.
      if (steering && moved) {
        const k = 1 - Math.exp(-dt * 6);
        v.x += (p.x - v.x) * k;
        v.z += (p.z - v.z) * k;
      }
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      scene.dispose();
    };
  }, [gl, look, focused]);

  // -------------------------------------------------------------------------
  const ground = (x: number, y: number, h = 0) => groundAt(camera.current, x, y, size.width, size.height, h);
  function tap(x: number, y: number) {
    const { farm, ghost, visiting } = latest.current;
    const cam = camera.current,
      at = ground(x, y);
    if (ghost) return at && carry(at);
    // A bubble is part of the thing it belongs to.
    if (!visiting) {
      let best: Thing | undefined,
        near = 1.1;
      for (const t of farm.things) {
        if (!bubbleOf(t, Date.now())) continue;
        const c = middle(t.kind, t),
          b = bubbleAt(t.kind);
        const s = onScreen(cam, c.x, b.y, c.z, size.width, size.height);
        const away = s ? Math.hypot(s.x - x, s.y - y) / (s.metre * b.size * 0.5) : Infinity;
        if (away < near) [best, near] = [t, away];
      }
      if (best) return props.tapThing(best);
    }
    const t = thingAt(farm, cam, x, y, size.width, size.height);
    if (t && t.kind !== 'path') return props.tapThing(t);
    if (!at) return;
    if (at.x < -27.6 && at.x > -34.5 && at.z > 1 && at.z < 5.5) return props.tapBus();
    if (at.x > 24.8 && farmer.current.x > 20 && level(farm.xp) >= 10) return props.fish();
    const plot = plotUnder(at);
    if (plot >= 0 && !farm.land.includes(plot)) return props.tapLand(plot);
    props.tapGround();
    const clear = walkable(farm);
    if (clear(at.x, at.z)) route.current = aisleRoute(farmer.current, at, clear);
  }
  /** Put the thing in hand with its middle at a point. */
  function carry(p: Point) {
    const g = latest.current.ghost!;
    const [w, d] = sizeOf(g.kind, g.at.turn);
    const t = tileAt(p.x - ((w - 1) * 1.15) / 2, p.z - ((d - 1) * 1.15) / 2);
    const pair = g.kind === 'field' ? 2 : 1;
    const at = { ...g.at, x: Math.round(t.x / pair) * pair, z: Math.round(t.z / pair) * pair };
    if (at.x !== g.at.x || at.z !== g.at.z) props.moveGhost(at);
  }

  const drag = useRef({ x: 0, y: 0, moved: false, carrying: false, spread: 0 });
  const spreadOf = (e: GestureResponderEvent) => {
    const [a, b] = e.nativeEvent.touches ?? [];
    return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0;
  };
  const zoomBy = (k: number) => (view.current.zoom = clamp(view.current.zoom * k, zooms.near, zooms.far));
  function start(e: GestureResponderEvent) {
    const { locationX: x, locationY: y } = e.nativeEvent;
    const g = latest.current.ghost;
    let carrying = false;
    if (g) {
      const at = ground(x, y),
        c = middle(g.kind, g.at),
        [w, d] = sizeOf(g.kind, g.at.turn);
      carrying = !!at && Math.abs(at.x - c.x) < w * 0.6 + 0.9 && Math.abs(at.z - c.z) < d * 0.6 + 0.9;
    }
    drag.current = { x, y, moved: false, carrying, spread: 0 };
  }
  function slide(e: GestureResponderEvent) {
    const d = drag.current,
      spread = spreadOf(e);
    if (spread) {
      if (d.spread) zoomBy(d.spread / spread);
      Object.assign(d, { spread, moved: true });
      return;
    }
    // Lifting one of two fingers should not make the view jump.
    const { locationX: x, locationY: y } = e.nativeEvent;
    if (d.spread) return void Object.assign(d, { x, y, spread: 0 });
    if (Math.hypot(x - d.x, y - d.y) > 6) d.moved = true;
    if (!d.moved) return;
    const to = ground(x, y);
    if (d.carrying) {
      if (to) carry(to);
      return;
    }
    const from = ground(d.x, d.y);
    if (from && to) {
      const v = view.current;
      v.x = clamp(v.x + clamp(from.x - to.x, -4, 4), -30, 24);
      v.z = clamp(v.z + clamp(from.z - to.z, -4, 4), -13, 38);
    }
    Object.assign(d, { x, y });
  }

  // The mouse wheel zooms on the web.
  const surface = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = surface.current as unknown as HTMLElement | null;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(e.deltaY > 0 ? 1.1 : 0.91);
    };
    node?.addEventListener('wheel', wheel, { passive: false });
    return () => node?.removeEventListener('wheel', wheel);
  }, []);

  const buttons: [string, string, () => void][] = [
    ['Zoom in', '+', () => zoomBy(0.77)],
    ['Zoom out', '−', () => zoomBy(1.3)],
    ['Turn the view', '↻', () => (view.current.angle += Math.PI / 4)],
    ['Go to my farmer', '◎', () => Object.assign(view.current, { x: farmer.current.x, z: farmer.current.z })],
  ];
  const landscape = size.width > size.height;
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => resize(e.nativeEvent.layout)}>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={connect} />
      <View
        ref={surface}
        style={StyleSheet.absoluteFill}
        accessible
        accessibilityLabel="Your farm. Tap things to use them, drag to look around"
        onStartShouldSetResponder={() => !props.paused}
        onResponderGrant={start}
        onResponderMove={slide}
        onResponderRelease={(e) => !drag.current.moved && tap(e.nativeEvent.locationX, e.nativeEvent.locationY)}
      />
      {failed && <Text style={s.failed}>3D farm unavailable</Text>}
      {!props.ghost && (
        <View style={[{ position: 'absolute', bottom: inset.bottom + (landscape ? 12 : 84) }, leftHanded ? { left: inset.left + 10 } : { right: inset.right + 10 }]}>
          <Stick size={82} onMove={steer} disabled={props.paused} sprinting={sprinting} />
        </View>
      )}
      <View style={[s.tools, { top: inset.top + (landscape ? 62 : 166) }, leftHanded ? { left: inset.left + 9 } : { right: inset.right + 9 }]}>
        {buttons.map(([label, glyph, press]) => (
          <Pressable key={label} accessibilityLabel={label} accessibilityRole="button" style={s.tool} onPress={press}>
            <Text style={s.glyph}>{glyph}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
/** When something was put down on the farmer, step out to the nearest open ground. */
function stepFree(p: Point, clear: (x: number, z: number) => boolean) {
  for (let d = 0.25; d < 30; d += 0.25)
    for (let i = 0; i < 16; i++) {
      const [x, z] = [p.x + d * Math.cos((i * Math.PI) / 8), p.z + d * Math.sin((i * Math.PI) / 8)];
      if (clear(x, z)) return void Object.assign(p, { x, z });
    }
}
const s = StyleSheet.create({
  tools: { position: 'absolute', gap: 4 },
  tool: { backgroundColor: '#311f19CF', borderColor: '#ffe29a', borderWidth: 1, borderRadius: 13, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  glyph: { color: '#fff5cf', fontWeight: '700', fontSize: 21, lineHeight: 25 },
  failed: { position: 'absolute', alignSelf: 'center', top: '45%', backgroundColor: '#2c1b10D6', borderRadius: 10, padding: 8, color: '#fff4cd', fontWeight: '700' },
});

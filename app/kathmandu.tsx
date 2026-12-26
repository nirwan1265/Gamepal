import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSaveStore } from '@/src/account/AccountProvider';
import { useProgress } from '@/src/arcade/ProgressProvider';
import { characterKey, readLook } from '@/src/character/catalog';
import { Stick } from '@/src/components/sports/Stick';
import { useJoystick } from '@/src/hooks/useJoystick';
import { dusk, Shortcut, WorldHeader } from '@/src/lounge/Dusk';
import { RentalPanel } from '@/src/lounge/RentalPanel';
import { useRental } from '@/src/lounge/useRental';
import { vehicles } from '@/src/lounge/rentals';
import { Shop } from '@/src/arcade/ShopModal';
import {
  canWalk,
  center,
  clamp,
  ground,
  run,
  spinNearby,
  stepAt,
  steps,
  tau,
  wheels,
  type Point,
} from '@/src/kathmandu/hill';
import {
  atSoltini,
  casinoDoor,
  canRide,
  enteringCasino,
  destinations,
  shops,
  streetRoute,
  cameraBlocked,
  avenueLocation,
  gateZ,
  stairStart,
  sprintSpeed,
} from '@/src/kathmandu/avenue';
import { aisleRoute } from '@/src/nepville/plot';
import { cityRenderer } from '@/src/kathmandu/render';

const controls = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'ShiftLeft',
  'ShiftRight',
];
const doorstep = { x: casinoDoor.x, z: casinoDoor.z, yaw: -Math.PI / 2 };
const entrance = { x: 1.48, z: center + 26 };
const busStop = { x: 1.48, z: 7.6 };
const ringPoint = (angle: number) => ({ x: 11.72 * Math.sin(angle), z: center + 11.72 * Math.cos(angle) });
type Guide = 'Climb' | 'Circle' | 'Descend';

function route(mode: Guide, p: Point): Point[] {
  const side = Math.sign(p.x) || 1;
  const sameSide = (point: Point) => ({ ...point, x: point.x * side });
  if (mode === 'Climb') {
    const path = p.z >= 0 ? streetRoute(p, sameSide({ x: 1.48, z: 5 }), canWalk) : [];
    return [...path, sameSide(entrance)];
  }
  // The last tread is level with the courtyard but still between the handrails.
  if (p.z > -run) {
    if (mode === 'Descend') return [sameSide(busStop)];
    const landing = sameSide(entrance);
    return [landing, ...route('Circle', landing)];
  }
  const angle = Math.atan2(p.x, p.z - center);
  const target = mode === 'Descend' ? sameSide(entrance) : ringPoint(angle);
  const samples = aisleRoute(p, target, (x, z) => z <= -run && canWalk(x, z));
  // Keep turns, skipping intermediate samples on straight sections.
  const path = samples.filter((q, i) => {
    const a = samples[i - 1],
      b = samples[i + 1];
    return !a || !b || (a.x !== b.x && a.z !== b.z);
  });
  if (mode === 'Descend') return [...path, sameSide(busStop)];
  for (let i = 1; i <= 128; i++) path.push(ringPoint(angle - (tau * i) / 128));
  return path;
}

export default function Kathmandu() {
  const router = useRouter(),
    focused = useIsFocused(),
    inset = useSafeAreaInsets();
  const [left] = useJoystick();
  const { width } = useWindowDimensions();
  const room = width - inset.left - inset.right;
  const express = useLocalSearchParams<{ arrival?: string }>().arrival === 'soltini';
  const [shop, showShop] = useState(false);
  const [renting, showRentals] = useState(false);
  const [views, showViews] = useState(false);
  const [mounted, mount] = useState(false);
  const { rental, remaining } = useRental();
  const bike = mounted ? rental?.model : undefined;
  const riding = useRef(bike);
  riding.current = bike;
  useEffect(() => {
    if (!rental) mount(false);
  }, [rental]);
  const store = useSaveStore(),
    { walk } = useProgress();
  const [gl, setGL] = useState<GL>();
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false);
  const [boarding, board] = useState(false);
  const [sprinting, sprint] = useState(false);
  const [overview, setOverview] = useState(false);
  const aerial = useRef(false);
  aerial.current = overview;
  const [guide, setGuide] = useState<string>();
  const [status, setStatus] = useState({
    step: 0,
    bus: !express,
    spun: false,
    place: express ? casinoDoor.name : '',
    road: express,
    soltini: express,
    rideable: true,
  });
  const [directory, showDirectory] = useState(false);
  const [light, setLight] = useState<number>();
  const lighting = useRef(light);
  lighting.current = light;
  const player = useRef({ ...(express ? doorstep : { ...busStop, yaw: Math.PI }), stride: 0, travel: 0 });
  const view = useRef({ angle: express ? Math.PI / 2 : 0, tilt: express ? -0.078 : 0, dragX: 0, dragY: 0 });
  const axis = useRef({ x: 0, z: 0, fast: false });
  const path = useRef<Point[]>([]);
  const paused = useRef(false);
  const entering = useRef(false);
  const modalOpen = boarding || directory || renting || shop || views;
  paused.current = modalOpen;
  const enterCasino = useCallback(() => {
    if (entering.current) return;
    entering.current = true;
    path.current = [];
    setGuide(undefined);
    mount(false);
    setOverview(false);
    Object.assign(player.current, doorstep);
    Object.assign(view.current, { angle: Math.PI / 2, tilt: -0.078 });
    router.push('/casino');
  }, [router]);
  const stop = useCallback(() => {
    path.current = [];
    setGuide(undefined);
  }, []);
  const move = useCallback(
    (x: number, z: number, fast = false) => {
      if (x || z) {
        stop();
        setOverview(false);
      }
      axis.current = { x, z, fast };
      sprint(fast);
    },
    [stop],
  );

  function goTo(destination: (typeof destinations)[number]) {
    setOverview(false);
    showDirectory(false);
    const p = player.current;
    const descent = p.z < 0 ? route('Descend', p) : [];
    const start = descent.at(-1) ?? p;
    path.current = [...descent, ...streetRoute(start, destination, canWalk)];
    view.current.angle = destination.z > p.z ? Math.PI : 0;
    view.current.tilt = 0;
    if (path.current.length) setGuide(destination.name);
  }
  function guideWalk(mode: Guide) {
    setOverview(false);
    path.current = route(mode, player.current);
    view.current.angle = mode === 'Descend' ? Math.PI : 0;
    view.current.tilt = 0;
    setGuide(mode);
  }
  useEffect(() => {
    if (!gl || !focused) return;
    entering.current = false;
    let live = true,
      frame = 0,
      scene: ReturnType<typeof cityRenderer> | undefined;
    const keys = new Set<string>();
    const angles = wheels.map(() => 0),
      speeds = wheels.map(() => 0),
      touching = wheels.map(() => false);
    let distance = 0,
      time = 0,
      phase = 0,
      pace = 0,
      last = 0,
      spinningUntil = 0;
    let previousStatus = '';
    const p = player.current,
      v = view.current;
    let cameraY = ground(p.z, p.x);
    function flush() {
      if (distance > 0) walk(distance);
      distance = 0;
    }
    function clear() {
      keys.clear();
      move(0, 0);
      flush();
    }
    function key(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || !controls.includes(e.code)) return;
      if (e.type === 'keyup') keys.delete(e.code);
      else if (!paused.current) {
        e.preventDefault();
        setOverview(false);
        stop();
        keys.add(e.code);
      }
    }
    function tick(ms: number) {
      if (!live || !scene) return;
      const dt = Math.min(0.08, (ms - last) * 0.001);
      last = ms;
      if (paused.current || entering.current) {
        keys.clear();
        frame = requestAnimationFrame(tick);
        return;
      }
      time += dt;
      const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
      const stick = axis.current,
        goal = path.current[0];
      let dx = stick.x + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
      let dz = stick.z + held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp');
      const c = Math.cos(v.angle),
        s = Math.sin(v.angle);
      const model = riding.current;
      const fast = stick.fast || held('ShiftLeft', 'ShiftRight');
      const max = model ? vehicles[model].speed : 0;
      pace = model && (goal || dx || dz) ? Math.min(max, pace + dt * max * 2.8) : 0;
      const speed = model ? pace * (fast || goal ? 1 : 0.76) : fast ? sprintSpeed : 4;
      let travel = speed * dt;
      if (goal) {
        dx = goal.x - p.x;
        dz = goal.z - p.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.05) {
          path.current.shift();
          if (!path.current.length) {
            stop();
            const shop = shops.find((q) => q.z === goal.z && q.side * goal.x > 10);
            if (goal.x < -14) {
              p.yaw = -Math.PI / 2;
              v.angle = Math.PI / 2 + 0.52;
              v.tilt = 0.092;
            } else if (shop) {
              p.yaw = (shop.side * Math.PI) / 2;
              v.angle = (-shop.side * Math.PI) / 2;
              v.tilt = shop.z >= 320 ? -0.21 : -0.078;
            } else if (goal.z > 14) {
              p.yaw = 0;
              v.angle = Math.PI;
              v.tilt = goal.z > stairStart - 1 ? -0.49 : goal.z > 230 ? -0.133 : 0;
            }
          }
        }
        travel = Math.min(d, (model ? speed : p.z <= -run ? 3.65 : p.z > 8 || goal.z > 8 ? sprintSpeed : 7) * dt);
        if (d > 0) {
          dx /= d;
          dz /= d;
        }
        if (goal.z === busStop.z && p.z < 0) {
          v.angle = Math.PI;
        } else if (Math.hypot(goal.x, goal.z - center) < 12) {
          v.angle = Math.atan2(p.x, p.z - center) + 0.89;
        }
      } else {
        travel /= Math.max(1, Math.hypot(dx, dz));
        [dx, dz] = [dx * c + dz * s, -dx * s + dz * c];
      }
      const x = p.x,
        z = p.z;
      // Short steps keep motorbikes from skipping the median or narrow obstacles.
      const count = Math.ceil(travel / 0.25);
      for (let i = 0; i < count; i++) {
        const nextX = p.x + (dx * travel) / count;
        if (canWalk(nextX, p.z)) p.x = nextX;
        const nextZ = p.z + (dz * travel) / count;
        if (canWalk(p.x, nextZ)) p.z = nextZ;
      }
      if (!goal && enteringCasino(p, dx)) {
        enterCasino();
        return;
      }
      if (model && !canRide(p.z)) {
        riding.current = undefined;
        mount(false);
      }
      const moved = Math.hypot(p.x - x, p.z - z);
      if (moved) {
        if (!goal || path.current.length) p.yaw = Math.atan2(dx, dz);
        if (model) p.travel += moved;
        else distance += moved;
        phase += moved * 3.62;
        if (spinNearby(p, speeds, touching)) spinningUntil = time + 1.2;
      } else if (goal && dt > 0 && path.current[0] === goal) stop();
      p.stride = moved ? Math.sin(phase) * 0.83 : 0;
      speeds.forEach((speed, i) => {
        angles[i] -= speed * dt;
        speeds[i] = Math.max(0, speed - 4.6 * dt);
      });
      const step = stepAt(p.z);
      const bus = p.z >= 5 && p.z < 14 && p.x < 3 && p.x > -11;
      const spun = time < spinningUntil;
      const road = p.z >= 14;
      const place = road ? avenueLocation(p) : '';
      const soltini = atSoltini(p);
      const rideable = canRide(p.z);
      const key = [step, bus, spun, road, place, soltini, rideable].join('/');
      if (previousStatus !== key) {
        setStatus({ step, bus, spun, road, place, soltini, rideable });
        previousStatus = key;
      }
      cameraY += (ground(p.z, p.x) - cameraY) * (1 - Math.exp(-dt * 28));
      const sin = Math.sin(v.angle),
        cos = Math.cos(v.angle);
      // Pull back as the camera turns toward the taller mall facades.
      const storefrontView = p.z >= 320 && p.z < gateZ ? clamp((-p.x * sin - 8) / 3, 0, 1) : 0;
      let range = 5.9 + 4.05 * storefrontView;
      // Shorten the boom when a shrine, wall or the dome would hide the avatar.
      if (step === steps || step === 0) {
        for (let r = 0.6; r < range; r += 0.25) {
          const cz = p.z + r * cos;
          const cx = p.x + r * sin;
          const blocked = cz >= 14 ? cameraBlocked(cx, cz) : (cz >= 0 || cz <= -run) && !canWalk(cx, cz);
          if (blocked) {
            range = Math.max(1.1, r - 0.24);
            break;
          }
        }
      }
      const down = clamp((-cos - 0.1) * 1.25, 0, 1);
      const slope = clamp((p.z + run + 4) / 6, 0, 1) * clamp((5 - p.z) / 5, 0, 1);
      const tilt = clamp(v.tilt - (p.z > 14 ? 0.067 : 0.185) * cos + 0.29 * down * slope, -0.56, 0.86);
      const height = Math.max(
        ground(p.z + range * cos, p.x + range * sin) + 0.61,
        cameraY + 1.0 + range * (0.13 + Math.tan(tilt + 0.185) * 0.72),
      );
      const camera = aerial.current
        ? p.z >= 14 && p.z < 280
          ? { x: sin * 36, z: 268 + cos * 36, y: 11, angle: v.angle, tilt: 0.245 }
          : p.z >= 280 && p.z < 320
            ? { x: -26 + sin * 31, z: 297 + cos * 31, y: 17, angle: v.angle, tilt: 0.25 }
            : p.z >= 320 && p.z < gateZ
              ? { x: sin * 26, z: p.z + cos * 26, y: 18, angle: v.angle, tilt: 0.46 }
              : p.z >= gateZ
                ? { x: sin * 37, z: gateZ + 29 + cos * 37, y: 29, angle: v.angle, tilt: 0.595 }
                : { x: sin * 38, z: center + cos * 38, y: ground(-run) + 32, angle: v.angle, tilt: 0.61 }
        : { x: p.x + sin * range, z: p.z + cos * range, y: height, angle: v.angle, tilt };
      scene.draw(camera, { ...p, bike: riding.current }, angles, time, lighting.current);
      if (!frame) setReady(true);
      frame = requestAnimationFrame(tick);
    }
    const timer = setInterval(flush, 3000);
    const sub = AppState.addEventListener('change', clear);
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', key);
      window.addEventListener('keyup', key);
      window.addEventListener('blur', clear);
    }
    store
      .getItem(characterKey)
      .catch(() => null)
      .then((raw) => {
        if (!live) return;
        try {
          scene = cityRenderer(gl, readLook(raw));
          tick(0);
        } catch (error) {
          console.warn('Kathmandu renderer', error);
          setFailed(true);
        }
      });
    return () => {
      live = false;
      clearInterval(timer);
      clear();
      sub.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', key);
        window.removeEventListener('keyup', key);
        window.removeEventListener('blur', clear);
      }
      cancelAnimationFrame(frame);
      scene?.dispose();
    };
  }, [focused, gl, move, stop, store, walk, enterCasino]);

  const button = (label: string, press: () => void, bright = false) => (
    <Pressable accessibilityRole="button" style={[styles.button, bright && styles.gold]} onPress={press}>
      <Text style={[styles.copy, bright && { color: dusk.ink }]}>{label}</Text>
    </Pressable>
  );
  const summit = status.step === steps;
  const panoramic = status.place.startsWith('Soltini')
    ? 'Hotel view'
    : status.place.includes('King Mahendra')
      ? 'Street view'
      : shops.some((q) => q.z >= 320 && q.name === status.place)
        ? 'Street view'
        : status.place.includes('Palace')
          ? 'Garden view'
          : undefined;
  const places = () => {
    stop();
    showDirectory(true);
  };
  const toggleRide = (on: boolean) => {
    mount(on);
    setOverview(false);
    showRentals(false);
  };
  const location = (
    <View
      pointerEvents="none"
      style={[
        styles.label,
        room < 740 && {
          position: 'absolute',
          top: 61,
          maxWidth: room - (status.bus || status.place === casinoDoor.name ? 212 : 108),
        },
      ]}
    >
      <Text style={styles.copy}>
        {!ready
          ? failed
            ? '3D view unavailable'
            : 'Arriving in Kathmandu…'
          : guide === 'Climb' || guide === 'Descend'
            ? 'East stairs · ' + status.step + ' / ' + steps
            : guide && guide !== 'Circle'
              ? (bike ? 'Riding to ' : 'Walking to ') + guide
              : status.road
                ? status.place
                : summit
                  ? status.spun
                    ? 'Prayer wheels spinning'
                    : 'Swayambhunath · 365 / 365'
                  : status.step
                    ? 'East stairs · ' + status.step + ' / ' + steps
                    : 'Kathmandu · Swayambhunath'}
      </Text>
    </View>
  );
  return (
    <View style={styles.screen}>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={setGL} />
      <View
        pointerEvents={modalOpen ? 'none' : 'box-none'}
        aria-hidden={modalOpen}
        style={StyleSheet.absoluteFill}
      >
        <View
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Drag to look around Kathmandu"
          onStartShouldSetResponder={() => true}
          onResponderGrant={(e) => {
            view.current.dragX = e.nativeEvent.pageX;
            view.current.dragY = e.nativeEvent.pageY;
          }}
          onResponderMove={(e) => {
            const v = view.current,
              { pageX, pageY } = e.nativeEvent;
            v.angle -= (pageX - v.dragX) * 0.006;
            v.tilt = clamp(v.tilt + (pageY - v.dragY) * 0.004, -0.5, 0.58);
            v.dragX = pageX;
            v.dragY = pageY;
          }}
        />
        <View
          pointerEvents="box-none"
          style={{ position: 'absolute', left: inset.left + 10, right: inset.right + 10, top: inset.top + 10 }}
        >
          <WorldHeader width={room} openShop={() => showShop(true)}>
            {location}
          </WorldHeader>
        </View>
        <View style={[styles.row, { position: 'absolute', top: inset.top + 72, right: inset.right + 10 }]}>
          {ready && button('View', () => showViews(true))}
          {(failed || (!guide && (status.bus || status.place === casinoDoor.name))) &&
            button('Board bus', () => board(true))}
        </View>
        {ready && (
          <>
            <View
              style={[
                styles.stick,
                { bottom: inset.bottom + 14 },
                left ? { left: inset.left + 14 } : { right: inset.right + 14 },
              ]}
            >
              <Stick size={90} onMove={move} disabled={paused.current || !focused} sprinting={sprinting} />
            </View>
            <View
              style={[
                styles.actions,
                { alignItems: left ? 'flex-end' : 'flex-start' },
                { bottom: inset.bottom + 18 },
                left ? { right: inset.right + 14 } : { left: inset.left + 14 },
              ]}
            >
              <View style={[styles.row, { maxWidth: room - 133 }]}>
                {guide ? (
                  button(bike ? 'Stop riding' : 'Stop walking', stop)
                ) : (
                  <>
                    {status.soltini && button('Enter casino', enterCasino, true)}
                    {!status.step && !status.road && button('Climb stairs', () => guideWalk('Climb'))}
                    {!status.step && !status.road && button('Durbar Marg', () => goTo(destinations[1]))}
                    {summit && button('Walk clockwise', () => guideWalk('Circle'), true)}
                    {status.step > 0 && button('Walk down', () => guideWalk('Descend'))}
                  </>
                )}
              </View>
              <View style={[styles.row, { maxWidth: room - 133 }]}>
                <Shortcut icon="map" label="Places" onPress={places} />
                {status.rideable && (
                  <Shortcut
                    icon="cycle"
                    label={bike ? 'Dismount' : rental ? 'Ride ' + vehicles[rental.model].name : 'Cycle rental'}
                    caption={bike ? 'Dismount' : room > 620 ? (rental ? 'Ride' : 'Rent') : undefined}
                    onPress={() => (rental ? toggleRide(!bike) : showRentals(true))}
                  />
                )}
                {!guide &&
                  !status.soltini &&
                  !status.step &&
                  button('Soltini Casino', () => goTo(casinoDoor), true)}
                {status.road && !guide && room > 700 && button(bike ? 'Ride to…' : 'Walk to…', places)}
              </View>
            </View>
          </>
        )}
      </View>
      {views && (
        <View accessibilityViewIsModal style={styles.modal}>
          <View style={[styles.card, { maxHeight: '95%' }]}>
            <Text style={styles.title}>Camera & lighting</Text>
            <View style={styles.row}>
              {summit &&
                button(overview ? 'Back to ground' : 'Hilltop view', () => {
                  stop();
                  showViews(false);
                  view.current.angle = overview ? 0 : 2.77;
                  view.current.tilt = 0;
                  setOverview(!overview);
                })}
              {panoramic &&
                button(overview ? 'Back to ground' : panoramic, () => {
                  stop();
                  showViews(false);
                  view.current.angle = panoramic === 'Hotel view' ? Math.PI / 2 : Math.PI;
                  view.current.tilt = 0;
                  setOverview(!overview);
                })}
              {status.road && button(light === 1 ? 'Day view' : 'Night view', () => setLight(light === 1 ? 0 : 1))}
              {status.road && light !== undefined && button('Auto light', () => setLight(undefined))}
              {button(status.road ? 'Face palace' : 'Face stairs', () => {
                setOverview(false);
                showViews(false);
                view.current.angle = status.road
                  ? Math.PI
                  : summit
                    ? Math.atan2(player.current.x, player.current.z + run)
                    : 0;
                view.current.tilt = status.road ? -0.1 : 0;
              })}
            </View>
            {button('Close', () => showViews(false))}
          </View>
        </View>
      )}
      {shop && <Shop initial="games" close={() => showShop(false)} />}
      {renting && (
        <View accessibilityViewIsModal style={styles.modal}>
          <View style={[styles.card, { width: '94%', maxWidth: 870, maxHeight: '95%' }]}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={styles.title}>Cycle rental</Text>
              {button('Close', () => showRentals(false))}
            </View>
            <RentalPanel scroll rental={rental} remaining={remaining} riding={!!bike} mount={toggleRide} />
          </View>
        </View>
      )}
      {directory && (
        <View accessibilityViewIsModal style={styles.modal}>
          <View style={[styles.card, { maxHeight: '90%', width: '92%', maxWidth: 610 }]}>
            <Text style={styles.title}>{bike ? 'Ride to a place' : 'Walk to a place'}</Text>
            <ScrollView
              contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}
            >
              {destinations.map((d) => (
                <View key={d.name}>{button(d.name, () => goTo(d), true)}</View>
              ))}
            </ScrollView>
            {button('Close', () => showDirectory(false))}
          </View>
        </View>
      )}
      {boarding && (
        <View accessibilityViewIsModal style={styles.modal}>
          <View style={styles.card}>
            <Text style={styles.title}>{status.soltini ? 'Soltini' : 'Kathmandu'} bus stop</Text>
            {ready &&
              button(
                status.soltini ? 'Swayambhunath' : 'Soltini Casino',
                () => {
                  stop();
                  mount(false);
                  setOverview(false);
                  board(false);
                  Object.assign(player.current, status.soltini ? { ...busStop, yaw: Math.PI } : doorstep);
                  Object.assign(
                    view.current,
                    status.soltini ? { angle: 0, tilt: 0 } : { angle: Math.PI / 2, tilt: -0.078 },
                  );
                },
                true,
              )}
            {button('Chautari', () => router.dismissTo({ pathname: '/lounge', params: { arrival: 'bus' } }), true)}
            {button('Nepville', () => router.replace('/nepville'), true)}
            {button('Stay here', () => board(false))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: dusk.ink, alignItems: 'center' },
  label: {
    backgroundColor: '#171534df',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  title: { color: dusk.gold, fontFamily: 'Lilita', fontSize: 21 },
  copy: { fontWeight: '800', color: dusk.paper, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  stick: { position: 'absolute' },
  actions: { position: 'absolute', gap: 6 },
  button: {
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: dusk.ink,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#a99ae1',
    paddingHorizontal: 17,
  },
  gold: { backgroundColor: dusk.gold, borderColor: '#ffe0a4' },
  modal: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#17152a91',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: dusk.ink,
    borderColor: dusk.gold,
    borderWidth: 2,
    padding: 18,
    borderRadius: 18,
    gap: 10,
  },
});

import { Speedometer, useSpeed } from '@/src/lounge/Speedometer';
import { RunHud } from '@/src/components/RunHud';
import { runner, input, step as runStep, keys as runKeys, type Runner } from '@/src/games/run/engine';
import { route as runRoute } from '@/src/games/run/route';
import { SkateHud } from '@/src/components/SkateHud';
import { buttons } from '@/src/games/skate/controls';
import {
  press,
  pressSpecial,
  release,
  setDirection,
  resetInput,
  advance,
  rider,
  type Rider,
} from '@/src/games/skate/engine';
import { inside, skateStop } from '@/src/games/skate/park';
import { atPark, busPark, parkAngle, stairApproach, jamalShelter } from '@/src/kathmandu/transit';
import { bridgeCameraBlocked, pond } from '@/src/kathmandu/lakesidePath';
import { tailorStop } from '@/src/kathmandu/janbahalPath';
import { marketWalk, copperware, indra } from '@/src/kathmandu/gangaPath';
import { bhairavWalk, garuda, binayak } from '@/src/kathmandu/northCourt';
import { templeWalk } from '@/src/kathmandu/maruCourt';
import { tourFrom, type WalkPoint } from '@/src/kathmandu/courtWalk';
import { phatphateStop } from '@/src/kathmandu/phatphateDoor';
import { stairAt, stairPath } from '@/src/kathmandu/ascent';
import { CityMap, hillStop } from '@/src/kathmandu/CityMap';
import { streetStops, streetAt } from '@/src/kathmandu/dallu';
import {
  bridgeStep,
  inOldTown,
  eastOfHill,
  inSquare,
  onSukraPath,
  squareX,
  squareZ,
  maru,
  janbahal,
  ason,
  annapurnaView,
  jamalViews,
  lakeViews,
  enteringRosie,
  rosieDoorstep,
  balkumariView,
  whiteDurbar,
  market,
  kalBhairav,
  heritageStops,
} from '@/src/kathmandu/oldTown';
import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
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
import { WorldZoom } from '@/src/components/WorldZoom';
import { CameraLock, useCameraLock } from '@/src/components/CameraLock';
import { follow, steer } from '@/src/games/followCamera';
import { Stick } from '@/src/components/sports/Stick';
import { useJoystick } from '@/src/hooks/useJoystick';
import { dusk } from '@/src/lounge/Dusk';
import { useWorld } from '@/src/world/useWorld';
import { vehicles } from '@/src/vehicles/garage';
import { useGarage } from '@/src/vehicles/useGarage';
import { chase, controls as pedalling, cruise, drive, parked, speedOf } from '@/src/vehicles/drive';
import { ridingOut } from '@/src/vehicles/rideOut';
import { DriftButton, pedals, rideHint } from '@/src/vehicles/DriftButton';
import { specs } from '@/src/vehicles/specs';
import {
  canWalk,
  leftCourt,
  summitPath,
  summitClear,
  stupaCamera,
  center,
  clamp,
  ground,
  run,
  spinNearby,
  stepAt,
  steps,
  tau,
  allWheels,
  type Point,
} from '@/src/kathmandu/hill';
import {
  atSoltini,
  statue,
  margX,
  inMarg,
  hotelGate,
  hotelZ,
  pool,
  casinoDoor,
  canRide,
  enteringCasino,
  enteringMall, mallDoor, mallApproach, enteringBoutique, boutiqueDoors, type BoutiqueRoute,
  destinations,
  shops,
  streetRoute,
  cameraBlocked,
  avenueLocation,
  gateZ,
  stairStart,
  sprintSpeed,
} from '@/src/kathmandu/avenue';
import { dashMonkey, dashReturn } from '@/src/kathmandu/playSigns';
import { cityRenderer } from '@/src/kathmandu/render';
import { dashCamera } from '@/src/kathmandu/renderDash';
import { gait } from '@/src/character/moves';
import type { Errand } from '@/src/phone/friends';
import { useFriends } from '@/src/phone/FriendsProvider';
import { meetupAt, metUp, type Meetup } from '@/src/phone/meetups';
import { TaxiRide } from '@/src/phone/Phone';
import { PhotoMode } from '@/src/phone/PhotoMode';
import { capture as snap } from '@/src/phone/photos';
import { taxiFare, rideTime, taxiStops, type TaxiKey } from '@/src/phone/taxi';
import { useWallet } from '@/src/arcade/WalletProvider';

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
function stairCameraBlocked(x: number, z: number) {
  const stair = stairAt(-z);
  const offset = Math.abs(x - stair.x);
  return (
    (stair.divider > 1 && offset < stair.divider) ||
    (offset > stair.width && (stair.step > 329 || stair.step < 20))
  );
}
const doorstep = { x: casinoDoor.x, z: casinoDoor.z, yaw: Math.PI / 2 };
const entrance = { x: 1.48, z: center + 26 };
const jamalStop = jamalViews.find((site) => site.name === 'Jamal turn')!;
const jamalAngle = Math.atan2(jamalStop.x - jamalStop.lookX, jamalStop.z - jamalStop.lookZ);
const busRoutes = {
  park: { name: busPark.name, point: busPark, angle: parkAngle, tilt: 0 },
  jamal: { name: jamalStop.name, point: jamalStop, angle: jamalAngle, tilt: 0 },
  soltini: { name: 'Soltini Casino', point: doorstep, angle: -Math.PI / 2, tilt: -0.078 },
};
type Stop = keyof typeof busRoutes;
function boardingAt(p: Point & { deck: boolean }): Stop | undefined {
  if (p.deck) return;
  if (atPark(p.x, p.z)) return 'park';
  if (Math.hypot(p.x - squareX - jamalShelter.x, p.z - squareZ - jamalShelter.z) < 5.4) return 'jamal';
  if (Math.hypot(p.x - doorstep.x, p.z - doorstep.z) < 3.8) return 'soltini';
}
const ringPoint = (angle: number) => ({ x: 11.72 * Math.sin(angle), z: center + 11.72 * Math.cos(angle) });
type Guide = 'Climb' | 'Circle' | 'Descend' | 'Left courtyard' | 'Full court';

function route(mode: Guide, p: Point, returnToPark = true): WalkPoint[] {
  const side = Math.sign(p.x - stairAt(-p.z).x) || 1;
  const lane = { x: stairAt(-p.z).x + side * 2.52, z: p.z };
  const down = [
    ...stairPath(p.z, side, false),
    { ...stairApproach, x: side * stairApproach.x },
    ...(returnToPark ? [{ x: -10, z: 11 }, { x: busPark.x, z: 11 }, busPark] : []),
  ];
  const sameSide = (point: Point) => ({ ...point, x: point.x * side });
  if (mode === 'Climb') {
    if (inside(p.x, p.z))
      return [
        ...streetRoute(p, sameSide(stairApproach), canWalk),
        ...stairPath(0, side, true),
        sameSide(entrance),
      ];
    const onHill = p.z < 0 && !eastOfHill(p.x);
    const path = !onHill ? streetRoute(p, sameSide(stairApproach), canWalk) : [];
    return [...path, ...(onHill ? [lane] : []), ...stairPath(p.z, side, true), sameSide(entrance)];
  }
  // The last tread is level with the courtyard but still between the handrails.
  if (p.z > -run) {
    if (mode === 'Descend') return [lane, ...down];
    const landing = sameSide(entrance);
    return [landing, ...route(mode, landing)];
  }
  if (mode === 'Full court') return tourFrom(p);
  const angle = Math.atan2(p.x, p.z - center);
  const target =
    mode === 'Descend' ? sameSide(entrance) : mode === 'Left courtyard' ? leftCourt : ringPoint(angle);
  const path = summitPath(p, target);
  if (mode === 'Left courtyard') return path;
  if (mode === 'Descend') return [...path, ...down];
  for (let i = 1; i <= 128; i++) path.push(ringPoint(angle - (tau * i) / 128));
  return path;
}

// Use the same framing for direct links and arrivals through Places.
const margViews = [
  { key: 'statue', site: { ...statue, lookX: margX, lookZ: statue.z + 11 }, tilt: -0.36 },
  { key: 'garden', site: { ...hotelGate, name: 'Soltini garden', local: 'सोल्टिनी बगैँचा', x: margX + 24, z: hotelZ - 7.5, lookX: margX + 24, lookZ: hotelZ - 0.5 }, tilt: -0.15 },
  { key: 'hotel', site: { ...hotelGate, lookX: margX + 38, lookZ: hotelZ + 8 }, tilt: -0.23 },
  ...shops.map((q) => ({
    key:
      q.sign === 'DURBAR MALL'
        ? 'mall'
        : q.sign === 'TRAFFIC POLICE'
          ? 'police'
          : q.sign.toLowerCase().replaceAll(' ', '-'),
    site: q.sign === 'DURBAR MALL'
      ? { ...q, ...mallApproach, lookX: mallDoor.x, lookZ: mallDoor.z }
      : { ...q, lookX: margX + 14 * q.side, lookZ: q.z },
    tilt:
      q.sign === 'DURBAR MALL' ? -0.23 : q.sign === 'TRAFFIC POLICE'
        ? -0.279
        : q.sign === 'SOFT TUNES'
          ? -0.388
          : q.width >= 30
            ? -0.49
            : q.width >= 20
              ? -0.265
              : -0.19,
  })),
];
const marketViews = [
  ...['underpass', 'school', 'rani', 'flyover', 'bishwo', 'arch', 'mayalu', 'merge', 'galli'].map(
    (key, i) => ({
      key,
      site: lakeViews[i],
      tilt: [-0.14, -0.31, -0.1, -0.16, -0.43, -0.48, -0.41, -0.08, -0.08][i],
    }),
  ),
  ...['fork', 'chittadhar', 'bhotahity', 'books', 'skybridge', 'jamal'].map((key, i) => ({
    key,
    site: jamalViews[i],
    tilt: [-0.22, -0.1, -0.14, -0.11, -0.18, 0][i],
  })),
  ...margViews,
  { key: 'sukra', site: heritageStops.find((s) => s.name === 'Sukra Path')!, tilt: 0 },
  ...(['newroad', 'bishal', 'pipal', 'gate', 'kanti', 'hospital', 'mahankal', 'armygate', 'bend'] as const).map((key, i) => ({
    key,
    site: heritageStops.find(
      (s) => s.name === ['New Road', 'Bishal Bazar', 'Pipal Bot', 'New Road Gate', 'Kanti Path', 'Army Hospital', 'Mahankal Temple', 'Army Gate', 'Kanti Path Bend'][i],
    )!,
    tilt: [-0.06, -0.2, -0.24, -0.12, -0.05, -0.32, -0.12, -0.14, -0.05][i],
  })),
  { key: 'janbahal', site: janbahal, tilt: -0.23 },
  { key: 'balkumari', site: balkumariView, tilt: -0.055 },
  { key: 'ason', site: ason, tilt: -0.18 },
  { key: 'phatphate', site: heritageStops.find((s) => s.name === phatphateStop.name)!, tilt: -0.1 },
  { key: 'annapurna', site: annapurnaView, tilt: -0.16 },
];

export default function Kathmandu() {
  const router = useRouter(),
    focused = useIsFocused(),
    inset = useSafeAreaInsets();
  const [left] = useJoystick();
  const { width } = useWindowDimensions();
  const room = width - inset.left - inset.right;
  const { arrival, taxi, trip } = useLocalSearchParams<{ arrival?: string; taxi?: string; trip?: string }>();
  const skateStart = arrival === 'skate';
  const express = arrival === 'soltini',
    shrineStart = arrival === 'bhairav',
    marketStart = arrival === 'market',
    durbarStart = arrival === 'durbar',
    marketLane = marketViews.find((v) => v.key === arrival),
    laneStart = !!marketLane,
    squareStart = arrival === 'basantapur' || shrineStart || marketStart || durbarStart || laneStart,
    arrivalPoint =
      marketLane?.site ??
      (marketStart ? market : durbarStart ? whiteDurbar : shrineStart ? kalBhairav : maru);
  const [eyeLevel, setEyeLevel] = useState(shrineStart || (laneStart && arrival !== 'jamal' && arrival !== 'sukra'));
  const eye = useRef(eyeLevel);
  eye.current = eyeLevel;
  const [rideNotice, setRideNotice] = useState('');
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const warnMotorbike = useCallback((bicyclesAllowed: boolean) => {
    if (noticeTimer.current !== undefined) return;
    setRideNotice(bicyclesAllowed
      ? 'Can’t ride a motorbike here. Walk or use a bicycle.'
      : 'Can’t ride a motorbike here. Continue on foot.');
    noticeTimer.current = setTimeout(() => {
      noticeTimer.current = undefined;
      setRideNotice('');
    }, 2600);
  }, []);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);
  const gesture = useRef<{ name: string; start?: number } | undefined>(undefined);
  // The phone: taxi rides, the camera (a button-free photo mode) and the gallery.
  const capture = useRef(false);
  const [camera, setCamera] = useState(false);
  const [selfie, setSelfie] = useState(false);
  const [flash, setFlash] = useState(0);
  const [taxiRide, setTaxiRide] = useState<{ name: string; cost: number; ms: number } | undefined>();
  // The shared world controls keep photos; the tick loop reaches them through this ref.
  const keepPhoto = useRef<(uri: string) => void>(() => {});
  const { spend } = useWallet();
  const placeName = useRef('Kathmandu');
  // A friend who asked to meet stands at the spot until you arrive, and a little after.
  const { state: friendly, meet } = useFriends();
  const meetup = useRef<{ spot: Meetup; who: string; met: boolean } | undefined>(undefined);
  const greet = useRef(meet);
  greet.current = meet;
  const promised = friendly.errand?.kind === 'meet' ? friendly.errand : undefined;
  useEffect(() => {
    if (promised) {
      const spot = meetupAt(promised.target);
      meetup.current = spot && { spot, who: promised.who, met: !!promised.owed };
      return;
    }
    if (!meetup.current?.met) {
      meetup.current = undefined;
      return;
    }
    const id = setTimeout(() => (meetup.current = undefined), 20000);
    return () => clearTimeout(id);
  }, [promised]);
  const [views, showViews] = useState(false);
  const [mounted, mount] = useState(false);
  const sampleSpeed = useSpeed();
  const { mine } = useGarage();
  const bike = mounted ? mine?.model : undefined;
  const riding = useRef(bike);
  riding.current = bike;
  /** How the bike is moving; the physics are in src/vehicles/drive.ts. */
  const ride = useRef(parked());
  useEffect(() => {
    if (!mine) mount(false);
  }, [!mine]);
  const store = useSaveStore(),
    { walk } = useProgress();
  const [gl, setGL] = useState<GL>();
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false);
  const [boarding, board] = useState(false);
  const [sprinting, sprint] = useState(false);
  const [overview, setOverview] = useState<boolean | 'stupa'>(false);
  const orbit = useRef({ angle: 0, elevation: 0 });
  const aerial = useRef(overview);
  aerial.current = overview;
  const [guide, setGuide] = useState<string>();
  const [status, setStatus] = useState({
    step: 0,
    bus: (express ? 'soltini' : arrival === 'jamal' ? 'jamal' : squareStart ? undefined : 'park') as
      | Stop
      | undefined,
    spun: false,
    place: express ? casinoDoor.name : squareStart ? arrivalPoint.name : '',
    road: express || squareStart,
    soltini: express,
    rideable: true,
    footpath: true,
    monkey: false,
  });
  const [directory, showDirectory] = useState(false);
  const [light, setLight] = useState<number>();
  const lighting = useRef(light);
  lighting.current = light;
  const arrivalAngle = Math.atan2(arrivalPoint.x - arrivalPoint.lookX, arrivalPoint.z - arrivalPoint.lookZ);
  const player = useRef({
    ...(skateStart
      ? { x: skateStop.x, z: skateStop.z, yaw: Math.PI / 2 }
      : squareStart
        ? {
            x: arrivalPoint.x,
            z: arrivalPoint.z,
            yaw: marketStart || durbarStart || laneStart ? arrivalAngle + Math.PI : Math.PI / 2,
          }
        : express
          ? doorstep
          : { x: busPark.x, z: busPark.z, yaw: parkAngle + Math.PI }),
    stride: 0,
    travel: 0,
    deck: false,
  });
  const view = useRef({
    angle: skateStart
      ? -Math.PI / 2
      : marketStart || durbarStart || laneStart
        ? arrivalAngle
        : shrineStart
          ? -Math.PI / 2
          : squareStart
            ? -1.45
            : express
              ? -Math.PI / 2
              : parkAngle,
    tilt: skateStart
      ? 0.1
      : (marketLane?.tilt ??
        (marketStart
          ? 0.24
          : durbarStart
            ? -0.18
            : shrineStart
              ? -0.31
              : squareStart
                ? -0.23
                : express
                  ? -0.078
                  : 0)),
    dragX: 0,
    dragY: 0,
  });
  const zoom = useRef(1);
  const [distancePercent, setDistancePercent] = useState(100);
  function cameraDistance(percent: number) {
    const distance = clamp(percent, 55, 190);
    zoom.current = distance / 100;
    setDistancePercent(distance);
    setEyeLevel(false);
    setOverview(false);
  }
  const lock = useCameraLock();
  const axis = useRef({ x: 0, z: 0, fast: false });
  const path = useRef<WalkPoint[]>([]);
  const paused = useRef(false);
  const entering = useRef(false);
  const [running, setRunning] = useState<Runner | null>(() => arrival === 'run' ? runner(Date.now()) : null);
  const dash = useRef(running);
  const skate = useRef<Rider | null>(null);
  const [skating, setSkating] = useState<Rider | null>(null);
  const [breakTime, setBreakTime] = useState(false);
  const enterVenue = useCallback(
    (venue: '/casino' | '/rosie' | '/showroom' | BoutiqueRoute) => {
      if (entering.current) return;
      entering.current = true;
      path.current = [];
      setGuide(undefined);
      mount(false);
      setOverview(false);
      const outside =
        venue === '/showroom'
          ? mallDoor
          : venue === '/rosie'
            ? rosieDoorstep
            : (() => {
                const d = boutiqueDoors.find((b) => b.route === venue);
                return d ? { x: d.x, z: d.z, yaw: d.yaw } : doorstep;
              })();
      Object.assign(player.current, outside, { deck: false, stride: 0 });
      Object.assign(view.current, { angle: outside.yaw - Math.PI, tilt: -0.078 });
      router.push(venue);
    },
    [router],
  );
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
      if (skate.current && !paused.current) setDirection(skate.current, x, -z);
      sprint(fast);
    },
    [stop],
  );

  function changeRun(start: boolean) {
    stop();
    move(0, 0);
    mount(false);
    riding.current = undefined;
    setOverview(false);
    // Every run ends back at the top of the steps, beside the monkey.
    if (!start && dash.current) {
      Object.assign(player.current, dashReturn, { deck: false, stride: 0 });
      Object.assign(view.current, { angle: dashReturn.yaw - Math.PI, tilt: -0.078 });
    }
    dash.current = start ? runner(Date.now()) : null;
    setRunning(dash.current);
  }
  function changeSkate(mode: 'free' | 'jam' | 'walk') {
    stop();
    move(0, 0);
    setBreakTime(false);
    mount(false);
    riding.current = undefined;
    setOverview(false);
    setEyeLevel(false);
    const p = player.current;
    const r =
      mode === 'walk'
        ? null
        : mode === 'free' && !skate.current && inside(p.x, p.z)
          ? rider(p.x, p.z)
          : rider(undefined, undefined, mode === 'jam');
    if (r) Object.assign(p, { x: r.x, z: r.z, yaw: r.yaw, stride: 0, deck: false });
    Object.assign(view.current, { angle: p.yaw - Math.PI, tilt: 0.24 });
    skate.current = r;
    setSkating(r);
  }
  function travelByBus(id: Stop) {
    stop();
    move(0, 0);
    mount(false);
    riding.current = undefined;
    setOverview(false);
    setEyeLevel(false);
    const { point, angle, tilt } = busRoutes[id];
    Object.assign(player.current, {
      x: point.x,
      z: point.z,
      deck: false,
      yaw: angle + Math.PI,
      stride: 0,
      travel: 0,
    });
    Object.assign(view.current, { angle, tilt });
    board(false);
  }
  /** Where a taxi drops you, and which way you face. */
  function taxiSpot(key: TaxiKey) {
    if (key === 'park') return { x: busPark.x, z: busPark.z, angle: parkAngle, tilt: 0 };
    if (key === 'summit') return { x: dashReturn.x, z: dashReturn.z, angle: dashReturn.yaw - Math.PI, tilt: -0.078 };
    if (key === 'skate') return { x: skateStop.x, z: skateStop.z, angle: -Math.PI / 2, tilt: -0.1 };
    const { site, tilt } = marketViews.find((v) => v.key === key)!;
    const look = site as { lookX?: number; lookZ?: number };
    const angle = look.lookX === undefined ? 0 : Math.atan2(site.x - look.lookX, site.z - (look.lookZ ?? site.z));
    return { x: site.x, z: site.z, angle, tilt };
  }
  const bookTaxi = (key: TaxiKey, cost: number) =>
    takeTaxi(taxiSpot(key), taxiStops.find((t) => t.key === key)!.name, cost);
  /** Walk or ride to a friend: their meeting spot, or the door of the place they are in. */
  function goToFriend(errand: Errand, by: 'walk' | 'taxi') {
    if (errand.kind === 'meet') {
      const stop = meetupAt(errand.target)?.stop;
      if (!stop) return;
      if (by === 'walk') return goTo(stop);
      const angle = Math.atan2(stop.x - stop.lookX, stop.z - stop.lookZ);
      return void takeTaxi({ x: stop.x, z: stop.z, angle, tilt: -0.08 }, stop.name, taxiFare);
    }
    if (errand.target === 'Rosie') {
      const door = lakeViews[5];
      if (by === 'walk') return goTo(door);
      const angle = Math.atan2(door.x - door.lookX, door.z - door.lookZ);
      return void takeTaxi({ x: door.x, z: door.z, angle, tilt: -0.2 }, 'Rosie', taxiFare);
    }
    const shop = boutiqueDoors.find((d) => d.name === errand.target);
    if (by === 'walk') return goTo(shop ?? casinoDoor);
    void bookTaxi(shop ? 'clothing' : 'hotel', taxiFare);
  }
  async function takeTaxi(spot: ReturnType<typeof taxiSpot>, name: string, cost: number) {
    if (!(await spend(cost))) return;
    world.close();
    stop();
    move(0, 0);
    const ms = rideTime(Math.hypot(spot.x - player.current.x, spot.z - player.current.z));
    setTaxiRide({ name, cost, ms });
    setTimeout(() => {
      dropAt(spot);
      setTaxiRide(undefined);
    }, ms);
  }
  /** Step out of the taxi. */
  function dropAt(spot: ReturnType<typeof taxiSpot>) {
    stop();
    mount(false);
    riding.current = undefined;
    setOverview(false);
    setEyeLevel(false);
    Object.assign(player.current, { x: spot.x, z: spot.z, deck: false, yaw: spot.angle + Math.PI, stride: 0, travel: 0 });
    Object.assign(view.current, { angle: spot.angle, tilt: spot.tilt });
  }
  // A taxi from another world, already paid for there. This screen may have been open all along.
  useEffect(() => {
    const to = taxiStops.find((t) => t.key === taxi);
    if (to) dropAt(taxiSpot(to.key));
  }, [taxi, trip]);
  function goTo(destination: WalkPoint & { name: string }) {
    setOverview(false);
    showDirectory(false);
    const p = player.current;
    const descent = p.z < 0 && !eastOfHill(p.x) && !inside(p.x, p.z) ? route('Descend', p, false) : [];
    const start = descent.at(-1) ?? p;
    const end = destination.name === 'Durbar Mall' ? mallApproach : destination;
    path.current = [...descent, ...streetRoute(start, end, canWalk)];
    view.current.angle = destination.z > p.z ? Math.PI : 0;
    view.current.tilt = 0;
    if (path.current.length) setGuide(destination.name);
  }
  function seeTemples(tour: 'Temple walk' | 'Bhairav walk' | 'Market walk' = 'Temple walk') {
    setOverview(false);
    const approach = streetRoute(player.current, tour === 'Market walk' ? whiteDurbar : maru, canWalk);
    if (!approach.length) return;
    const walk = tour === 'Market walk' ? marketWalk : tour === 'Bhairav walk' ? bhairavWalk : templeWalk;
    path.current = [...approach, ...walk(squareX, squareZ)];
    setGuide(tour);
  }
  function guideWalk(mode: Guide) {
    setOverview(false);
    path.current = route(mode, player.current);
    if (mode !== 'Full court') {
      view.current.angle = mode === 'Descend' ? Math.PI : 0;
      view.current.tilt = 0;
    }
    setGuide(path.current.length ? mode : undefined);
  }
  useEffect(() => {
    if (!gl || !focused) return;
    entering.current = false;
    let live = true,
      frame = 0,
      scene: ReturnType<typeof cityRenderer> | undefined;
    const keys = new Set<string>();
    const angles = allWheels.map(() => 0),
      speeds = allWheels.map(() => 0),
      touching = allWheels.map(() => false);
    let distance = 0,
      time = 0,
      last = 0,
      spinningUntil = 0;
    let previousStatus = '';
    const p = player.current,
      v = view.current;
    let cameraY = ground(p.z, p.x, p.deck);
    function flush() {
      if (distance > 0) walk(distance);
      distance = 0;
    }
    function clear() {
      keys.clear();
      if (dash.current?.phase === 'playing') dash.current.phase = 'paused';
      if (skate.current) {
        resetInput(skate.current);
        if (skate.current.remaining > 0) setBreakTime(true);
      }
      move(0, 0);
      flush();
    }
    function skateAxes() {
      return [
        axis.current.x + Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
        -axis.current.z + Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')),
      ] as const;
    }
    function key(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (dash.current) {
        const action = runKeys[e.code];
        if (action) {
          e.preventDefault();
          if (!e.repeat && e.type === 'keydown') input(dash.current, action);
        }
        return;
      }
      const r = skate.current;
      if (r) {
        const button = buttons[e.code as keyof typeof buttons];
        if (
          !button &&
          e.code !== 'Space' &&
          !['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.code)
        )
          return;
        e.preventDefault();
        if (paused.current || e.repeat) return;
        if (e.code === 'Space') {
          if (e.type === 'keydown') pressSpecial(r);
          return;
        }
        if (button) {
          if (e.type === 'keydown') press(r, button);
          else release(r, button);
        } else {
          if (e.type === 'keydown') keys.add(e.code);
          else keys.delete(e.code);
          setDirection(r, ...skateAxes());
        }
        return;
      }
      if (e.code === 'KeyM' && e.type === 'keydown' && !e.repeat && !paused.current) {
        e.preventDefault();
        stop();
        showDirectory(true);
        return;
      }
      if (!controls.includes(e.code)) return;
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
      const dt = Math.min(skate.current?.contest ? 0.3 : 0.08, (ms - last) * 0.001);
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
      const race = dash.current;
      if (race && race.phase !== 'intro') {
        keys.clear();
        runStep(race, dt);
        const pos = runRoute(race.d, race.dir, race.offset);
        const cam = dashCamera(race);
        scene.draw(cam, { ...p, ...pos, race, deck: false, stride: 0 }, angles, time, lighting.current);
        frame = requestAnimationFrame(tick);
        return;
      }
      const r = skate.current;
      if (r) {
        advance(r, dt, ...skateAxes());
        Object.assign(p, { x: r.x, z: r.z, yaw: r.yaw, stride: 0, deck: false });
        const turn = r.yaw - Math.PI - v.angle;
        v.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(dt * 8, 1);
        cameraY += (r.y - cameraY) * (1 - Math.exp(-dt * 9));
        const y = Math.max(1.8, cameraY + 3.3, r.y + 2.45);
        // Leave a little room beside the rider to see rails on the approach.
        const cam = {
          x: r.x + Math.sin(v.angle) * 4.45 + 0.76 * Math.cos(v.angle),
          z: r.z + Math.cos(v.angle) * 4.45 - 0.76 * Math.sin(v.angle),
          y,
          angle: v.angle,
          tilt: Math.atan2(y - r.y - 1.52, 4.45),
        };
        scene.draw(cam, { ...p, skate: r }, angles, time, lighting.current);
        frame = requestAnimationFrame(tick);
        return;
      }
      let dx = stick.x + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
      let dz = stick.z + held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp');
      const following = lock.enabled.current && !aerial.current && !goal;
      const model = riding.current;
      const fast = stick.fast || held('ShiftLeft', 'ShiftRight');
      if (!model && speedOf(ride.current)) ride.current = parked();
      const d = ride.current;
      const driving = model && !goal;
      const pedal = pedalling(dx, dz, stick.fast || !!held('KeyW', 'ArrowUp'), pedals.drift);
      const speed = fast ? sprintSpeed : 4;
      let travel = speed * dt;
      if (goal) {
        dx = goal.x - p.x;
        dz = goal.z - p.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.05) {
          path.current.shift();
          if (!path.current.length) {
            stop();
            const margView = margViews.find(({ site }) => site.x === goal.x && site.z === goal.z);
            const site = [...heritageStops, ...streetStops].find((d) => d.x === goal.x && d.z === goal.z);
            if (goal.view !== undefined) {
              if (inSquare(goal)) {
                v.angle = goal.view;
                v.tilt = goal.pitch ?? 0;
                p.yaw = v.angle + Math.PI;
                if (site === kalBhairav && !eye.current) v.angle += 0.31;
              } else p.yaw = Math.PI;
            } else if (goal === leftCourt) {
              v.angle = -0.27;
              p.yaw = v.angle + Math.PI;
              v.tilt = 0.115;
            } else if (site) {
              v.angle = Math.atan2(goal.x - site.lookX, goal.z - site.lookZ);
              p.yaw = v.angle + Math.PI;
              if (
                !eye.current &&
                (site === kalBhairav || site.name === garuda.name || site.name === binayak.name)
              )
                v.angle += 0.31;
              v.tilt =
                site === market
                  ? 0.24
                  : site === whiteDurbar
                    ? -0.18
                    : site === maru
                      ? -0.23
                      : !inSquare(site)
                        ? 0
                        : site.name === 'Taleju Temple'
                          ? -0.51
                          : -0.295;
              const marketView = marketViews.find((entry) => entry.site === site);
              if (marketView) v.tilt = marketView.tilt;
              if (site.name === tailorStop.name) v.tilt = -0.19;
              if (site.name === copperware.name || site.name === indra.name) v.tilt = -0.085;
            } else if (goal.x === skateStop.x && goal.z === skateStop.z) {
              v.angle = -Math.PI / 2;
              v.tilt = 0.1;
              p.yaw = Math.PI / 2;
            } else if (goal === busPark) {
              v.angle = parkAngle;
              p.yaw = parkAngle + Math.PI;
              v.tilt = 0;
            } else if (margView) {
              v.angle = Math.atan2(goal.x - margView.site.lookX, goal.z - margView.site.lookZ);
              v.tilt = margView.tilt;
              p.yaw = v.angle + Math.PI;
            } else if (goal === casinoDoor || goal === pool) {
              v.angle = goal === pool ? 0 : -Math.PI / 2;
              v.tilt = goal === pool ? -0.23 : -0.078;
              p.yaw = v.angle + Math.PI;
            } else if (goal.z > 14) {
              p.yaw = 0;
              v.angle = Math.PI;
              v.tilt = goal.z > stairStart - 1 ? -0.49 : inMarg(goal) ? -0.133 : 0;
            }
          }
        }
        travel = Math.min(
          d,
          (model
            ? cruise(ride.current, specs[model], path.current.reduce((sum, b, i, all) => sum + (i ? Math.hypot(b.x - all[i - 1].x, b.z - all[i - 1].z) : 0), d), dt)
            : goal.view !== undefined && inSquare(p)
              ? p.z > squareZ + 158 && p.x > squareX + 70
                ? 1.58
                : 3.49
              : p.z <= -run && !eastOfHill(p.x)
                ? 3.65
                : p.z > 8 || goal.z > 8
                  ? sprintSpeed
                  : 7) * dt,
        );
        if (d > 0) {
          dx /= d;
          dz /= d;
        }
        if (!inside(p.x, p.z) && !eastOfHill(p.x) && p.z < 0 && p.z > -run && Math.abs(goal.z - p.z) > 0.05) {
          const direction = Math.sign(p.z - goal.z);
          const offset = stairAt(-p.z + direction * 6).x - stairAt(-p.z).x;
          const turn = Math.atan2(-offset, direction * 6) - v.angle;
          v.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(dt * 5, 1);
        } else if (goal.view !== undefined) {
          const arrivalOffset = !eye.current && goal.x === kalBhairav.x && goal.z === kalBhairav.z ? 0.31 : 0;
          const turn = goal.view + arrivalOffset - v.angle;
          v.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(dt * 2.25, 1);
          v.tilt += ((goal.pitch ?? 0) - v.tilt) * Math.min(dt * 2.25, 1);
        } else if (path.current.at(-1) === leftCourt) {
          const t = clamp((-p.x - 15) / 11, 0, 1);
          v.angle = 0.83 - t * 1.1;
          v.tilt = 0.085 + t * 0.03;
        } else if (p.z <= -run && p.x < 0 && path.current.some((point) => point.z === stairApproach.z)) {
          // Look along the terrace until the two stair walls come into view.
          const t = clamp((-p.x - entrance.x) / 4, 0, 1);
          v.angle = -Math.PI + t * (Math.PI - 1.11);
          v.tilt = t * 0.12;
        } else if (d > 0.08 && (inOldTown(p.x, p.z) || inMarg(p) || p.x < -8) && (goal.z > 0 || eastOfHill(goal.x))) {
          // Look beyond the current waypoint, especially at the narrow galli turns.
          const next = path.current[1] ?? goal;
          const mix = clamp((4 - d) / Math.max(0.1, Math.hypot(next.x - goal.x, next.z - goal.z)), 0, 1);
          const turn =
            Math.atan2(p.x - goal.x - (next.x - goal.x) * mix, p.z - goal.z - (next.z - goal.z) * mix) -
            v.angle;
          v.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(dt * 6, 1);
          v.tilt = inMarg(p) ? -0.132 : -0.018;
        } else if (goal.z === entrance.z && goal.z < p.z) {
          v.angle = 0;
          v.tilt = 0;
        } else if (goal.z === stairApproach.z && p.z < 0 && !eastOfHill(p.x)) {
          v.angle = Math.PI;
        } else if (Math.hypot(goal.x, goal.z - center) < 12) {
          v.angle = Math.atan2(p.x, p.z - center) + 0.89;
        }
      } else if (!driving) {
        travel /= Math.max(1, Math.hypot(dx, dz));
        if (following) {
          [dx, dz] = steer(p, dx, dz, dt);
          if (!lock.dragging.current) {
            follow(v, p.yaw, dt);
            v.tilt *= Math.exp(-12 * dt);
          }
        } else {
          const c = Math.cos(v.angle), s = Math.sin(v.angle);
          [dx, dz] = [dx * c + dz * s, -dx * s + dz * c];
        }
      }
      const x = p.x,
        z = p.z;
      // Slow guided walks at occupied waypoints so a crowded entrance cannot strand the guide.
      if (goal && !scene.contact.allows(p,p.x+dx*travel,p.z+dz*travel)) travel*=.32;
      // Short steps keep motorbikes from skipping the median or narrow obstacles.
      const motor = model && vehicles[model].motor;
      // Manual riders stay mounted at the boundary. Guided routes continue on foot.
      function permitsMotor(a: number, b: number, deck: boolean) {
        if (!motor || goal || canRide(b, a, deck, true)) return true;
        warnMotorbike(canRide(b, a, deck));
        return false;
      }
      const nudge = scene.contact.yieldStep(p, !goal && !dx && !dz && !skate.current && speedOf(d) < 0.3,
        (a,b)=>bridgeStep(p,a,b,canWalk) === p.deck && (!motor || canRide(b, a, p.deck, true)));
      if (nudge) Object.assign(p,nudge);
      if (driving) {
        let kerb = false,
          bridge = false;
        const contact = scene.contact;
        drive(p, d, specs[model], pedal, dt, {
          open: (a, b) => {
            const deck = bridgeStep(p, a, b, canWalk);
            if (deck === undefined || !contact.allows(p, a, b)) return false;
            bridge = deck;
            const allowed = !motor || canRide(b, a, deck, true);
            kerb ||= !allowed;
            return allowed;
          },
          moved: () => (p.deck = bridge),
        });
        if (kerb) warnMotorbike(canRide(p.z, p.x, p.deck));
        if (!aerial.current) {
          chase(v, p, d, dt, lock.dragging.current);
          if (!d.look) v.tilt *= Math.exp(-3 * dt);
        }
        [dx, dz] = [p.x - x, p.z - z];
      }
      const count = driving ? 0 : Math.ceil(travel / 0.25);
      for (let i = 0; i < count; i++) {
        const nextX = p.x + (dx * travel) / count;
        const xLevel = bridgeStep(p, nextX, p.z, canWalk);
        if (xLevel !== undefined && permitsMotor(nextX, p.z, xLevel) && (goal || scene.contact.allows(p,nextX,p.z))) {
          p.deck = xLevel;
          p.x = nextX;
        }
        const nextZ = p.z + (dz * travel) / count;
        // Follow a bending parapet when pushing forward against it.
        const zLevel = bridgeStep(p, p.x, nextZ, canWalk);
        if (zLevel !== undefined && permitsMotor(p.x, nextZ, zLevel) && (goal || scene.contact.allows(p,p.x,nextZ))) {
          p.deck = zLevel;
          p.z = nextZ;
        } else if (zLevel === undefined && !inside(p.x, p.z) && !eastOfHill(p.x) && nextZ < 0 && nextZ > -run) {
          const aligned = p.x + stairAt(-nextZ).x - stairAt(-p.z).x;
          if (canWalk(aligned, nextZ) && permitsMotor(aligned, nextZ, false)) {
            p.x = aligned;
            p.z = nextZ;
          }
        }
      }
      if (!goal && enteringMall(p, dx)) {
        enterVenue('/showroom');
        return;
      }
      const boutiqueDoor = goal ? undefined : enteringBoutique(p, dx);
      if (boutiqueDoor) {
        enterVenue(boutiqueDoor.route);
        return;
      }
      if (!goal && enteringCasino(p, dx)) {
        enterVenue('/casino');
        return;
      }
      if (!goal && !model && enteringRosie(p, dz)) {
        enterVenue('/rosie');
        return;
      }
      if (model && !canRide(p.z, p.x, p.deck, vehicles[model].motor)) {
        if (motor) warnMotorbike(canRide(p.z, p.x, p.deck));
        riding.current = undefined;
        mount(false);
      }
      const moved = Math.hypot(p.x - x, p.z - z);
      sampleSpeed(model ? moved : 0, dt);
      if (model && goal && dt > 0) Object.assign(d, { vx: (p.x - x) / dt, vz: (p.z - z) / dt, x: p.x, z: p.z });
      if (moved) {
        const heading = Math.atan2(dx, dz) - p.yaw;
        if (model && goal) p.yaw += Math.atan2(Math.sin(heading), Math.cos(heading)) * (1 - Math.exp(-10 * dt));
        else if (!driving && !following && (!goal || path.current.length)) p.yaw = Math.atan2(dx, dz);
        if (model) p.travel += moved * (Math.cos(heading) < 0 ? -1 : 1);
        else distance += moved;
        if (spinNearby(p, speeds, touching)) spinningUntil = time + 1.2;
      } else if (goal && dt > 0 && path.current[0] === goal) stop();
      gait(p, model ? 0 : moved, dt);
      speeds.forEach((speed, i) => {
        angles[i] -= speed * dt;
        speeds[i] = Math.max(0, speed - 4.6 * dt);
      });
      const atSkate = inside(p.x, p.z) || Math.hypot(p.x - skateStop.x, p.z - skateStop.z) < 5.1;
      const step = atSkate || eastOfHill(p.x) ? 0 : stepAt(p.z);
      const bus = boardingAt(p);
      const spun = time < spinningUntil;
      const road =
        !atSkate && ((p.z >= 14 && !(p.x < -13.35 && p.z < 34)) || inOldTown(p.x, p.z));
      const place = atSkate
        ? skateStop.name
        : p.deck
          ? p.z > squareZ
            ? 'Jamal Skybridge'
            : 'Skybridge'
          : bus === 'park'
            ? busPark.name
            : road
              ? avenueLocation(p)
              : '';
      const soltini = atSoltini(p);
      const rideable = canRide(p.z, p.x, p.deck);
      const footpath = !canRide(p.z,p.x,p.deck,true);
      const monkey = step === steps && Math.hypot(p.x - dashMonkey.x, p.z - dashMonkey.z) < 5;
      const key = [step, bus, spun, road, place, soltini, rideable, footpath, monkey].join('/');
      if (previousStatus !== key) {
        setStatus({ step, bus, spun, road, place, soltini, rideable, footpath, monkey });
        placeName.current = place || 'Kathmandu';
        previousStatus = key;
      }
      cameraY += (ground(p.z, p.x, p.deck) - cameraY) * (1 - Math.exp(-dt * 28));
      const sin = Math.sin(v.angle),
        cos = Math.cos(v.angle);
      // Pull back as the camera turns toward the taller mall facades.
      const storefrontView = inMarg(p) && p.z < gateZ ? clamp((-(p.x - margX) * sin) / 3, 0, 1) : 0;
      const scale = zoom.current;
      // Hang back a little as the bike gets faster.
      const rush = model ? 1 + 0.16 * Math.min(1.2, speedOf(d) / specs[model].top) + 0.18 * d.rush : 1;
      let range = scale * rush * (p.deck ? 4.6 : 5.9 + 4.05 * storefrontView);
      // Shorten the boom when a shrine, wall or the dome would hide the avatar.
      {
        for (let r = 0.6; r < range; r += 0.25) {
          const cz = p.z + r * cos;
          const cx = p.x + r * sin;
          const blocked = p.deck
            ? bridgeCameraBlocked(cx - squareX, cz - squareZ)
            : eastOfHill(cx) && cz < 14
              ? !inside(cx, cz) && (!inSquare({ x: cx, z: cz }) || cameraBlocked(cx, cz))
              : (cz >= 14 || inSquare({ x: cx, z: cz })) && !inside(cx, cz)
              ? cameraBlocked(cx, cz)
              : cz <= -run
                ? !summitClear(cx, cz, true)
                : cz >= 0
                  ? !canWalk(cx, cz)
                  : p.z > -run && stairCameraBlocked(cx, cz);
          if (blocked) {
            range = Math.max(p.z <= -run && !eastOfHill(p.x) ? 0.31 : 1.1, r - 0.24);
            break;
          }
        }
      }
      const down = clamp((-cos - 0.1) * 1.25, 0, 1);
      const slope = clamp((p.z + run + 4) / 6, 0, 1) * clamp((5 - p.z) / 5, 0, 1);
      const onCourt = clamp((-p.z - run) / 3, 0, 1);
      const tilt = clamp(
        v.tilt - (road ? 0.067 : 0.185) * cos * (1 - onCourt) + 0.29 * down * slope,
        -0.56,
        0.86,
      );
      const height = Math.max(
        ground(p.z + range * cos, p.x + range * sin) + 0.61,
        cameraY + 1.0 + 1.05 * storefrontView + range * (0.13 + Math.tan(tilt + 0.185) * 0.72),
      );
      // As the boom shortens beside a stall, lift it and aim at the torso.
      const tight = road ? clamp((3.5 - range) / 2.4, 0, 1) : 0;
      const followHeight = height + tight * Math.max(0, cameraY + 2.65 - height);
      const followTilt = tilt + 0.144 * storefrontView;
      const deckTilt = clamp(v.tilt, -0.25, 0.55);
      const deckHeight = 1.48 + scale * (2.46 + 1.8 * deckTilt);
      const onSukra = aerial.current && onSukraPath(p);
      const camera =
        atSkate && aerial.current
          ? { x: 38 + sin * 32, z: -6 + cos * 32, y: 42, angle: v.angle, tilt: 0.91 }
          : inside(p.x, p.z)
            ? {
                x: p.x + sin * 5 * scale,
                z: p.z + cos * 5 * scale,
                y: Math.max(1.8, cameraY + 1.45 + 1.65 * scale),
                angle: v.angle,
                tilt: Math.atan2(Math.max(1.8, cameraY + 1.45 + 1.65 * scale) - cameraY - 1.45, 5 * scale) + v.tilt - 0.21,
              }
            : aerial.current === 'stupa'
              ? stupaCamera(orbit.current.angle, orbit.current.elevation)
              : aerial.current && place === 'Rani Pokhari'
                ? {
                    x: squareX + pond.x + sin * 46,
                    z: squareZ + pond.z + cos * 46,
                    y: 22,
                    angle: v.angle,
                    tilt: 0.4,
                  }
                : aerial.current
                  ? !onSukra && inSquare(p) && p.z >= squareZ + 38
                    ? {
                        x: squareX + (p.x > squareX + 103 ? 118 : p.x < squareX + 33 ? 3 : 72) + sin * 49,
                        z: squareZ + (p.x > squareX + 103 ? 85 : p.x < squareX + 33 ? 127 : 151) + cos * 49,
                        y: 47,
                        angle: v.angle,
                        tilt: 0.711,
                      }
                    : inOldTown(p.x, p.z)
                      ? {
                          x: p.x + sin * (onSukra ? 16 : 28),
                          z: p.z + cos * (onSukra ? 16 : 28),
                          y: onSukra ? 28 : 36,
                          angle: v.angle,
                          tilt: onSukra ? 1.04 : 0.88,
                        }
                      : inMarg(p) && p.z >= gateZ
                        ? {
                            x: margX + sin * 37,
                            z: gateZ + 29 + cos * 37,
                            y: 29,
                            angle: v.angle,
                            tilt: 0.595,
                          }
                        : inMarg(p) && place.startsWith('Soltini')
                          ? {
                              x: margX + 27 + sin * 37,
                              z: hotelZ + cos * 37,
                              y: 19,
                              angle: v.angle,
                              tilt: 0.29,
                            }
                          : inMarg(p)
                            ? { x: margX + sin * 23, z: p.z + cos * 23, y: 23, angle: v.angle, tilt: 0.67 }
                            : {
                                x: sin * 55,
                                z: center - 5 + cos * 55,
                                y: ground(-run) + 49,
                                angle: v.angle,
                                tilt: 0.69,
                              }
                  : p.deck
                    ? // Lift the sightline over the uphill steps when descending, and
                      // keep the avatar framed when turning beside a shop wall.
                      {
                        x: p.x + sin * range,
                        z: p.z + cos * range,
                        y: cameraY + deckHeight,
                        angle: v.angle,
                        tilt: Math.atan2(deckHeight - 1.48, range) + 0.24 * deckTilt,
                      }
                    : (inSquare(p) || inMarg(p)) && !model && (eye.current || (scale === 1 && cameraY > 5.02))
                      ? { x: p.x, z: p.z, y: cameraY + 1.47, angle: v.angle, tilt }
                      : {
                          x: p.x + sin * range,
                          z: p.z + cos * range,
                          y: followHeight,
                          angle: v.angle,
                          tilt: followTilt + tight * (Math.atan2(followHeight - cameraY - 1.05, range) - followTilt),
                        };
      const pose = gesture.current;
      if (pose) pose.start ??= time;
      const friend = meetup.current;
      if (friend && !friend.met && metUp(friend.spot, p) && !p.deck) {
        friend.met = true;
        greet.current();
      }
      const emote =
        pose && time - (pose.start ?? time) < 3 && !riding.current && !p.stride ? pose.name : undefined;
      scene.draw(
        camera,
        { ...p, bike: riding.current, ride: ride.current, friend, emote, yaw: emote ? v.angle : p.yaw },
        angles,
        time,
        lighting.current,
      );
      if (capture.current) {
        // Read the frame just drawn, before the browser clears it.
        capture.current = false;
        snap(gl!).then((uri) => {
          if (uri) keepPhoto.current(uri);
        });
        setFlash(Date.now());
      }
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
          setFailed(false);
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
  }, [focused, gl, move, stop, store, walk, enterVenue, sampleSpeed, warnMotorbike]);

  const button = (label: string, press: () => void, bright = false) => (
    <Pressable accessibilityRole="button" style={[styles.button, bright && styles.gold]} onPress={press}>
      <Text style={[styles.copy, bright && { color: dusk.ink }]}>{label}</Text>
    </Pressable>
  );
  const summit = status.step === steps;
  const panoramic =
    status.road && inSquare(player.current)
      ? 'Square view'
      : status.road && inOldTown(player.current.x, player.current.z)
        ? 'Street view'
        : status.place.startsWith('Soltini')
          ? 'Hotel view'
          : status.place.includes('Palace')
            ? 'Garden view'
            : inMarg(player.current)
              ? 'Street view'
              : undefined;
  const places = () => {
    stop();
    showDirectory(true);
  };
  const toggleRide = (on: boolean, model = mine?.model) => {
    const p = player.current;
    const motor = !!model && vehicles[model].motor;
    const allowed = canRide(p.z, p.x, p.deck, motor);
    if (on && motor && !allowed) warnMotorbike(canRide(p.z, p.x, p.deck));
    mount(on && allowed);
    if (on && allowed && noticeTimer.current === undefined) {
      setRideNotice(rideHint);
      noticeTimer.current = setTimeout(() => {
        noticeTimer.current = undefined;
        setRideNotice('');
      }, 4500);
    }
    setOverview(false);
  };
  // Leaving the bike shop on a bike: start outside its door, facing the square.
  useEffect(() => {
    if (!focused || !ridingOut()) return;
    const door = boutiqueDoors.find((d) => d.route === '/phatphate')!,
      yaw = door.yaw + Math.PI;
    Object.assign(player.current, { x: door.x + 2.4, z: door.z, yaw, deck: false, stride: 0 });
    Object.assign(view.current, { angle: yaw - Math.PI, tilt: 0.05 });
    toggleRide(true);
  }, [focused]);
  const motorRestricted = mine && vehicles[mine.model].motor && status.footpath;
  const world = useWorld({
    place: placeName.current,
    pause: () => {
      stop();
      move(0, 0);
    },
    places: { open: places },
    emote: (name) => {
      toggleRide(false);
      setEyeLevel(false);
      gesture.current = { name };
    },
    ride: {
      riding: !!bike,
      can: !!status.rideable && !motorRestricted,
      footpath: status.footpath || !canRide(player.current.z, player.current.x, player.current.deck, true),
      blocked: status.rideable ? undefined : 'Walk back to the street to rent or ride a bike.',
      toggle: toggleRide,
    },
    // The camera button opens camera mode; photos taken there go straight to the Gallery.
    snap: () => {
      stop();
      move(0, 0);
      setCamera(true);
    },
    taxis: taxiStops.map((t) => {
      const spot = taxiSpot(t.key);
      return { ...t, metres: Math.round(Math.hypot(spot.x - player.current.x, spot.z - player.current.z)) };
    }),
    book: bookTaxi,
    go: goToFriend,
    noCalls: !ready || boarding || directory || views || !!taxiRide || !!running || !!skating || camera,
  });
  keepPhoto.current = (uri) => world.photo(uri, true);
  const modalOpen = boarding || directory || views || world.busy || !!taxiRide;
  paused.current = modalOpen || breakTime;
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
          : guide === 'Climb' && status.road
            ? bike
              ? 'Riding to Swayambhu'
              : 'Walking to Swayambhu'
            : guide === 'Climb' || guide === 'Descend'
              ? 'East stairs · ' + status.step + ' / ' + steps
              : guide === 'Bhairav walk' || guide === 'Temple walk' || guide === 'Market walk'
                ? 'Basantapur · ' + guide
                : guide === 'Full court'
                  ? 'Swayambhu · Full court'
                  : guide && status.road && streetAt(player.current.x, player.current.z)
                    ? status.place
                    : guide && guide !== 'Circle'
                      ? (bike ? 'Riding to ' : 'Walking to ') + guide
                      : status.road || status.place === skateStop.name || status.bus === 'park'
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
          pointerEvents={running || skating ? 'none' : 'auto'}
          accessibilityLabel="Drag to look around Kathmandu"
          onStartShouldSetResponder={() => true}
          onResponderGrant={(e) => {
            lock.dragging.current = true;
            view.current.dragX = e.nativeEvent.pageX;
            view.current.dragY = e.nativeEvent.pageY;
          }}
          onResponderRelease={() => { lock.dragging.current = false; }}
          onResponderTerminate={() => { lock.dragging.current = false; }}
          onResponderMove={(e) => {
            const v = view.current,
              { pageX, pageY } = e.nativeEvent;
            if (aerial.current === 'stupa') {
              orbit.current.angle -= (pageX - v.dragX) * 0.006;
              orbit.current.elevation = clamp(orbit.current.elevation + (pageY - v.dragY) * 0.004, 0, 1);
            } else {
              v.angle -= (pageX - v.dragX) * 0.006;
              v.tilt = clamp(v.tilt + (pageY - v.dragY) * 0.004, -0.5, 0.58);
            }
            v.dragX = pageX;
            v.dragY = pageY;
          }}
        />
        {camera ? (
          <PhotoMode
            shoot={() => (capture.current = true)}
            flip={() => {
              // Selfie: swing the camera round in front of you; back again on the way out.
              view.current.angle = player.current.yaw + (selfie ? Math.PI : 0);
              view.current.tilt = 0;
              setSelfie(!selfie);
            }}
            selfie={selfie}
            close={() => {
              if (selfie) view.current.angle = player.current.yaw + Math.PI;
              setSelfie(false);
              setCamera(false);
            }}
            last={world.photos[0]}
            flash={flash}
          />
        ) : running ? <RunHud r={running} exit={() => changeRun(false)} /> : skating ? (
          <SkateHud
            r={skating}
            left={left}
            move={move}
            change={changeSkate}
            paused={breakTime}
            pause={setBreakTime}
          />
        ) : overview === 'stupa' ? (
          <View style={{ position: 'absolute', top: inset.top + 12, right: inset.right + 12 }}>
            {button('Back to ground', () => setOverview(false))}
          </View>
        ) : (
          <>
            <View
              pointerEvents="box-none"
              style={{
                position: 'absolute',
                left: inset.left + 10,
                right: inset.right + 10,
                top: inset.top + 10,
              }}
            >
              {world.top(location, room)}
              {bike && vehicles[bike].motor && <Speedometer sample={sampleSpeed} />}
            </View>
            <View
              style={[styles.row, { position: 'absolute', top: inset.top + 72, right: inset.right + 10 }]}
            >
              {ready && button('View', () => { setDistancePercent(Math.round(zoom.current * 100)); showViews(true); })}
              {(failed || (!guide && (status.bus || status.place === casinoDoor.name))) &&
                button('Board bus', () => board(true))}
            </View>
            {rideNotice && !modalOpen && (
              <View
                pointerEvents="none"
                style={[styles.label, styles.notice, { top: inset.top + (room < 740 ? 117 : 74) }]}
              >
                <Text accessibilityLiveRegion="polite" style={[styles.copy, { textAlign: 'center' }]}>
                  {rideNotice}
                </Text>
              </View>
            )}
            {ready && (
              <>
                {!overview && <WorldZoom zoom={zoom} onZoom={()=>setEyeLevel(false)} reset={() => {
                  setEyeLevel(false);
                  Object.assign(view.current, {angle: player.current.yaw - Math.PI, tilt: 0});
                }} />}
                <View
                  style={[
                    styles.stick,
                    { bottom: inset.bottom + 14 },
                    left ? { left: inset.left + 14 } : { right: inset.right + 14 },
                  ]}
                >
                  {!overview && <CameraLock {...lock} />}
                  <Stick
                    size={90}
                    onMove={move}
                    disabled={paused.current || !focused}
                    sprinting={sprinting}
                  />
                </View>
                <View
                  style={[
                    styles.actions,
                    { alignItems: left ? 'flex-end' : 'flex-start' },
                    { bottom: inset.bottom + 18 },
                    left ? { right: inset.right + 14 } : { left: inset.left + 14 },
                  ]}
                >
                  <View style={{ flexDirection: left ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 8 }}>
                  {bike && !guide && <DriftButton paused={paused.current || !focused} />}
                  <View
                    style={[
                      styles.row,
                      {
                        maxWidth: (summit && room < 1120 ? Math.min(room - 133, 280) : room - 133) - (bike ? 80 : 0),
                        justifyContent: left ? 'flex-end' : 'flex-start',
                      },
                    ]}
                  >
                    {guide ? (
                      button(bike ? 'Stop riding' : 'Stop walking', stop)
                    ) : status.place === skateStop.name ? (
                      <>
                        {button('Free skate', () => changeSkate('free'), true)}
                        {button('60s Jam', () => changeSkate('jam'))}
                        {button(overview ? 'Back to ground' : 'Park view', () => setOverview(!overview))}
                      </>
                    ) : (
                      <>
                        {!bike &&
                          panoramic === 'Square view' &&
                          button('Temple walk', () => seeTemples(), true)}
                        {!bike &&
                          panoramic === 'Square view' &&
                          button('Bhairav walk', () => seeTemples('Bhairav walk'), true)}
                        {!bike &&
                          panoramic === 'Square view' &&
                          button('Market walk', () => seeTemples('Market walk'), true)}
                        {status.soltini && button('Enter casino', () => enterVenue('/casino'), true)}
                        {status.monkey && button('Play Kathmandu Dash', () => changeRun(true), true)}
                        {['New Road', 'Bishal Bazar', 'Pipal Bot'].includes(status.place) && button('Skate park', () => goTo(skateStop))}
                        {!summit && !status.road && button('Climb stairs', () => guideWalk('Climb'))}
                        {status.place.startsWith('Mayalu') && button('Durbar Marg', () => goTo(statue), true)}
                        {!status.step && !status.road && button('Basantapur', () => goTo(maru), true)}
                        {summit && button('Left courtyard', () => guideWalk('Left courtyard'))}
                        {summit && button('Full court', () => guideWalk('Full court'))}
                        {summit && button('Walk clockwise', () => guideWalk('Circle'), true)}
                        {status.step > 0 && button('Walk down', () => guideWalk('Descend'))}
                      </>
                    )}
                  </View>
                  </View>
                  <View style={[styles.row, { maxWidth: room - 133 }]}>
                    {world.dock()}
                    {!guide &&
                      status.place === lakeViews[5].name &&
                      button('Enter Rosie', () => enterVenue('/rosie'), true)}
                    {!guide &&
                      status.place !== skateStop.name &&
                      status.place !== lakeViews[5].name &&
                      status.place !== 'Durbar Mall' &&
                      !status.soltini &&
                      !status.step &&
                      button('Soltini Casino', () => goTo(casinoDoor), true)}
                    {!guide && status.place === 'Durbar Mall' && button('Enter showroom', () => enterVenue('/showroom'), true)}
                    {!guide &&
                      boutiqueDoors.map((d) => status.place === d.name && <Fragment key={d.route}>{button('Enter ' + d.name, () => enterVenue(d.route), true)}</Fragment>)}
                    {status.road && !guide && room > 700 && button(bike ? 'Ride to…' : 'Walk to…', places)}
                  </View>
                </View>
              </>
            )}
          </>
        )}
      </View>
      {taxiRide && <TaxiRide {...taxiRide} />}
      {views && (
        <View accessibilityViewIsModal style={styles.modal}>
          <View style={[styles.card, { maxHeight: '95%' }]}>
            <ScrollView contentContainerStyle={{gap:10}}>
            <Text style={styles.title}>Camera & lighting</Text>
            <View style={styles.row}>
              <Text style={styles.copy}>Follow distance</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Decrease camera distance"
                disabled={distancePercent===55} style={styles.button} onPress={()=>cameraDistance(distancePercent-5)}>
                <Text style={styles.copy}>−</Text>
              </Pressable>
              <Text accessibilityLiveRegion="polite" style={[styles.copy,{width:46,textAlign:'center'}]}>{distancePercent}%</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Increase camera distance"
                disabled={distancePercent===190} style={styles.button} onPress={()=>cameraDistance(distancePercent+5)}>
                <Text style={styles.copy}>+</Text>
              </Pressable>
              {button('Reset distance',()=>cameraDistance(100))}
            </View>
            <View style={styles.row}>
              {summit &&
                button('Stupa view', () => {
                  stop();
                  showViews(false);
                  orbit.current = {
                    angle: Math.atan2(player.current.x, player.current.z - center),
                    elevation: 0,
                  };
                  setOverview('stupa');
                })}
              {summit &&
                button(overview ? 'Back to ground' : 'Hilltop view', () => {
                  stop();
                  showViews(false);
                  view.current.angle = overview ? 0 : 2.77;
                  view.current.tilt = 0;
                  setOverview(!overview);
                })}
              {(panoramic === 'Square view' || inMarg(player.current)) &&
                !player.current.deck &&
                !bike &&
                button(eyeLevel ? 'Third person' : 'Eye level', () => {
                  setOverview(false);
                  setEyeLevel(!eyeLevel);
                  showViews(false);
                })}
              {panoramic &&
                button(
                  overview ? 'Back to ground' : status.place === 'Rani Pokhari' ? 'Pond view' : panoramic,
                  () => {
                    stop();
                    showViews(false);
                    view.current.angle =
                      status.place === 'Rani Pokhari'
                        ? overview
                          ? 1.42
                          : 0.92
                        : onSukraPath(player.current)
                          ? ((player.current.x < squareX - 61 ? -1 : 1) * Math.PI) / 2
                          : panoramic === 'Hotel view'
                            ? -Math.PI / 2
                            : panoramic === 'Square view'
                              ? 3.62
                              : Math.PI;
                    view.current.tilt = 0;
                    setOverview(!overview);
                  },
                )}
              {status.road &&
                button(light === 1 ? 'Day view' : 'Night view', () => setLight(light === 1 ? 0 : 1))}
              {status.road && light !== undefined && button('Auto light', () => setLight(undefined))}
              {button(
                inMarg(player.current) ? 'Face palace' : status.road ? 'Face forward' : 'Face stairs',
                () => {
                  setOverview(false);
                  showViews(false);
                  view.current.angle = status.road
                    ? inMarg(player.current)
                      ? Math.PI
                      : player.current.yaw + Math.PI
                    : summit
                      ? Math.atan2(player.current.x, player.current.z + run)
                      : 0;
                  view.current.tilt = status.road ? -0.1 : 0;
                },
              )}
            </View>
            </ScrollView>
            {button('Close', () => showViews(false))}
          </View>
        </View>
      )}
      {world.overlays}
      {directory && (
        <View accessibilityViewIsModal style={styles.modal}>
          <CityMap
            player={player.current}
            ride={!!bike}
            close={() => showDirectory(false)}
            visit={(d) => {
              if (d === hillStop) {
                showDirectory(false);
                if (!summit) guideWalk('Climb');
              } else goTo(d);
            }}
          />
        </View>
      )}
      {boarding && (
        <View accessibilityViewIsModal style={styles.modal}>
          <View style={[styles.card, { maxWidth: Math.min(470, room - 18) }]}>
            <Text style={styles.title}>{status.bus ? busRoutes[status.bus].name : 'Kathmandu'}</Text>
            <View style={[styles.row, { justifyContent: 'center' }]}>
              {ready &&
                (Object.keys(busRoutes) as Stop[])
                  .filter((id) => id !== status.bus)
                  .map((id) => (
                    <View key={id}>{button(busRoutes[id].name, () => travelByBus(id), true)}</View>
                  ))}
              {button(
                'Chautari',
                () => router.dismissTo({ pathname: '/lounge', params: { arrival: 'bus' } }),
                true,
              )}
              {button('Nepville', () => router.replace('/nepville'), true)}
            </View>
            {button('Stay here', () => board(false))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: dusk.ink, alignItems: 'center' },
  notice: { position: 'absolute', alignSelf: 'center', maxWidth: '68%' },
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

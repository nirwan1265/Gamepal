// Indoor worlds (showroom, casino, shops): walking with a camera lock and zoom, on top of
// the shared world controls in src/world/useWorld.tsx.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { View } from 'react-native';
import { ui } from '../casino/controls';
import { useCameraLock } from '../components/CameraLock';
import { WorldZoom } from '../components/WorldZoom';
import { capture as snap } from '../phone/photos';
import { atExit, clearOfDoor, throughExit, type Exit } from '../world/exitDoor';
import { useWorld } from '../world/useWorld';
import { vehicles } from '../vehicles/garage';
import { useGarage } from '../vehicles/useGarage';
import { indoorStep, type IndoorPose } from './indoor';

export function useIndoor(
  pos: RefObject<IndoorPose>,
  tilt: number,
  where: { place: string; places: { label: string; open: () => void }; noCalls?: boolean; exit?: Exit; leave?: () => void },
) {
  const lock = useCameraLock(),
    zoom = useRef(1);
  const { mine } = useGarage();
  const [mounted, mount] = useState(false);
  const capture = useRef(false);
  // The exit door: show its button when close, and leave when walking through.
  const [byExit, setByExit] = useState(false);
  const left = useRef(false);
  const pedal = mine && !vehicles[mine.model].motor;
  const bike = mounted && pedal ? mine.model : undefined;
  const active = useRef(bike);
  useEffect(() => {
    active.current = bike;
    if (!bike) mount(false);
  }, [bike]);
  const world = useWorld({
    place: where.place,
    noCalls: where.noCalls,
    places: where.places,
    emote: (name) => {
      mount(false);
      pos.current.emote = name;
      pos.current.time = 0;
    },
    ride: { riding: !!bike, can: !!pedal, footpath: true, toggle: (on) => mount(on) },
    snap: () => {
      capture.current = true;
    },
  });
  const step = (
    x: number,
    z: number,
    dt: number,
    speed: number,
    clear: (x: number, z: number) => boolean,
  ) => {
    const p = pos.current;
    p.bike = active.current;
    p.distanceScale = zoom.current;
    if ((p.time ?? 0) > 3) p.emote = undefined;
    const { exit, leave } = where;
    const open = exit ? (x: number, z: number) => clear(x, z) && clearOfDoor(exit, x, z) : clear;
    const moved = indoorStep(p, x, z, dt, speed, open, lock.enabled.current, lock.dragging.current, tilt);
    if (exit) {
      setByExit(atExit(exit, p));
      if (throughExit(exit, p) && !left.current) {
        left.current = true;
        leave?.();
      }
    }
    return moved;
  };
  /** Call right after drawing a frame: takes the photo the camera button asked for. */
  function captureFrame(gl: GL) {
    if (!capture.current) return;
    capture.current = false;
    snap(gl).then((uri) => world.photo(uri));
  }
  const controls = () => <View style={[ui.row, { justifyContent: 'flex-start' }]}>{world.dock()}</View>;
  const camera = (
    <WorldZoom
      zoom={zoom}
      reset={() => {
        pos.current.angle = pos.current.yaw - Math.PI;
        pos.current.tilt = tilt;
      }}
    />
  );
  const release = () => {
    lock.dragging.current = false;
  };
  return {
    step,
    lock,
    controls,
    overlay: world.overlays,
    busy: world.busy,
    top: world.top,
    camera,
    capture,
    captureFrame,
    release,
    byExit,
  };
}

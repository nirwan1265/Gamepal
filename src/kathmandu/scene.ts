// Shared types for the Kathmandu renderer, its place files (draw*.ts) and its
// feature modules (render*.ts). cityRenderer builds one Scene and passes it to
// each; every frame it passes them the same Frame.
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import type { Look } from '../character/catalog';
import type { Runner } from '../games/run/engine';
import type { Rider } from '../games/skate/engine';
import type { StreetContact } from '../games/streetContact';
import type { TrafficBike } from '../lounge/cycles';
import type { Drive } from '../vehicles/drive';
import type { Vehicle } from '../vehicles/garage';
import type { Point } from './hill';
import type { Fleet } from './renderTraffic';

export type Player = Point & {
  skate?: Rider;
  race?: Runner;
  emote?: string;
  yaw: number;
  stride: number;
  phase?: number;
  run?: number;
  travel: number;
  deck?: boolean;
  bike?: Vehicle;
  ride?: Drive;
  /** A phone friend waiting to meet the player. */
  friend?: { spot: Point & { yaw: number }; who: string; met: boolean };
};
export type Camera = Point & { y: number; angle: number; tilt: number; orbitStupa?: boolean };
export type Part = {
  buffer: ReturnType<GL['createBuffer']>;
  count: number;
  elements?: ReturnType<GL['createBuffer']>;
};
export type Uniforms = Record<string, ReturnType<GL['getUniformLocation']>>;
export type Draw = (
  part: Part,
  x: number,
  y: number,
  z: number,
  size?: number,
  yaw?: number,
  stride?: number,
  tracked?: boolean,
) => void;

export type Scene = {
  gl: GL;
  u: Uniforms;
  look: Look;
  draw: Draw;
  upload: (data: Float32Array, indices?: Uint16Array) => Part;
  bikeMesh: (kind: TrafficBike) => Part;
  trim: (motor: boolean, x: number, y: number, z: number, size: number, yaw: number) => void;
  contact: StreetContact;
  cast: { player: Part; people: Part[]; locals: Part[]; residents: Part[]; pilgrims: Part[] };
  /** Meshes shared by several places, traffic or crowds. Built once in render.ts. */
  kit: {
    woodland: { near: Part; far: Part }[];
    jacaranda: Part;
    pigeons: Part[][];
    monkey: Part;
    statue: Part;
    shrine: Part;
    guardians: { buddha: Part; lion: Part; snow: Part; elephant: Part; garuda: Part };
    dog: Part;
    pasals: Map<string, Part>;
    uniforms: Part[];
    fleet: Fleet;
  };
};

export type Frame = {
  cam: Camera;
  p: Player;
  time: number;
  playerY: number;
  nearMarg: boolean;
  /** Prayer wheel spin angles, indexed like the Swayambhu wheels. */
  angles: number[];
  /** True when (x, z) is in front of the camera, allowing `pad` metres behind it. */
  facing: (x: number, z: number, pad: number) => boolean;
};

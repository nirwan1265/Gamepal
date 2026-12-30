// How each vehicle feels. `drive()` is the same for all of them; only these numbers differ.
// To add a car or a kart: add it here (and to `vehicles` in lounge/rentals.ts if it can be rented).
import { vehicles, type Vehicle } from '../lounge/rentals';

export type Spec = {
  /** Top speed in metres a second (x 3.6 for km/h), and the most it does in reverse. */
  top: number;
  reverse: number;
  /** Speeding up, braking, and slowing down by itself, in metres a second each second. */
  accel: number;
  brake: number;
  coast: number;
  /** How fast it can turn, in radians a second. */
  turn: number;
  /** How quickly sideways sliding stops: normally, and while drifting. Low is ice, high is rails. */
  grip: number;
  slide: number;
  /** Top speed is multiplied by this during the boost after a drift. */
  boost: number;
  /** Leaning in corners: about 1 for two wheels, slightly below 0 for a car, which rolls outward. */
  lean: number;
};

const top = (v: Vehicle) => vehicles[v].speed;
export const specs: Record<Vehicle, Spec> = {
  // Bicycles: gentle to start, light and quick to turn.
  city: { top: top('city'), reverse: 1.5, accel: 3.6, brake: 8, coast: 0.7, turn: 2.6, grip: 11, slide: 3, boost: 1.15, lean: 0.9 },
  trail: { top: top('trail'), reverse: 1.5, accel: 4.2, brake: 9.5, coast: 0.8, turn: 2.7, grip: 13, slide: 2.8, boost: 1.18, lean: 0.95 },
  enduro: { top: top('enduro'), reverse: 1.5, accel: 4.8, brake: 10.5, coast: 0.7, turn: 2.8, grip: 14, slide: 2.6, boost: 1.2, lean: 1 },
  // Motorbikes: strong pull and brakes. The street bike is nimble, the classic is heavy and slides more.
  street: { top: top('street'), reverse: 2, accel: 8, brake: 13, coast: 1.6, turn: 2.6, grip: 12, slide: 2.3, boost: 1.28, lean: 1 },
  classic: { top: top('classic'), reverse: 2, accel: 6.4, brake: 10.5, coast: 1.3, turn: 2.2, grip: 8.5, slide: 2, boost: 1.25, lean: 0.95 },
};

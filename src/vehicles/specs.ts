// How each vehicle feels. `drive()` is the same for all of them; only these numbers differ.
// To add a car or a kart: add it here (and to `vehicles` in garage.ts if it can be rented or bought).
import { vehicles, type Vehicle } from './garage';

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
  /** How quickly sideways sliding stops: normally, and while drifting. Low is ice, high is rails.
   *  A low `slide` makes long, wide drifts; a high one keeps them short and tight. */
  grip: number;
  slide: number;
  /** How quickly a drift charges the boost (1 is normal), how long the boosts last (1 is normal),
   *  and what top speed is multiplied by while boosting. */
  charge: number;
  boostTime: number;
  boost: number;
  /** Weight in kilos without the rider. A heavy one loses less speed when it scrapes something. */
  kilos: number;
  /** Leaning in corners: about 1 for two wheels, slightly below 0 for a car, which rolls outward. */
  lean: number;
};

const from = (v: Vehicle) => ({ top: vehicles[v].speed, kilos: vehicles[v].kilos });
export const specs: Record<Vehicle, Spec> = {
  // Quick to start and to turn. Short, tight drifts that charge fast.
  rani: { ...from('rani'), reverse: 1.5, accel: 4.6, brake: 8.5, coast: 0.8, turn: 2.95, grip: 12, slide: 3.8, charge: 1.3, boostTime: 0.8, boost: 1.17, lean: 0.9 },
  // Faster but slower to build up. Wide corners, long drifts, long boosts.
  hawa: { ...from('hawa'), reverse: 1.5, accel: 3.9, brake: 9.5, coast: 0.6, turn: 2.4, grip: 14, slide: 2, charge: 0.95, boostTime: 1.3, boost: 1.2, lean: 1 },
  // Strong pull, heavy and slidey, with the long drifts.
  gaida: { ...from('gaida'), reverse: 2, accel: 7.2, brake: 11.5, coast: 1.4, turn: 2.3, grip: 9.5, slide: 1.65, charge: 0.9, boostTime: 1.2, boost: 1.27, lean: 0.95 },
  // The motor makes it the quickest bicycle off the line. Fat tyres: lots of grip, short drifts.
  bijuli: { ...from('bijuli'), reverse: 1.5, accel: 6.2, brake: 9.5, coast: 1, turn: 2.6, grip: 15, slide: 3.4, charge: 1.25, boostTime: 0.95, boost: 1.18, lean: 0.85 },
  // Fastest bicycle, but it takes its time. Long, light drifts and the longest boost.
  aandhi: { ...from('aandhi'), reverse: 1.5, accel: 5.2, brake: 10, coast: 0.5, turn: 2.45, grip: 14.5, slide: 2, charge: 1, boostTime: 1.45, boost: 1.21, lean: 1 },
  // City motorbike: hard pull, quick to turn, drifts that are easy to hold.
  jhilke: { ...from('jhilke'), reverse: 2, accel: 8.6, brake: 12.5, coast: 1.4, turn: 2.55, grip: 10.5, slide: 2.1, charge: 1.1, boostTime: 1.05, boost: 1.26, lean: 1 },
  // Highest top speed, wide turns, the longest slides.
  gaida220: { ...from('gaida220'), reverse: 2, accel: 7.9, brake: 12.5, coast: 1.2, turn: 2.2, grip: 10, slide: 1.55, charge: 0.9, boostTime: 1.3, boost: 1.27, lean: 0.95 },
};

/** The bars in the shop, 0 to 1, read straight from the numbers above so they are always true. */
export function ratings(v: Vehicle) {
  const s = specs[v];
  const part = (value: number, low: number, high: number) => Math.max(0.08, Math.min(1, (value - low) / (high - low)));
  return [
    { label: 'Speed', value: part(s.top, 5, 20), note: Math.round(s.top * 3.6) + ' km/h' },
    { label: 'Pick-up', value: part(s.accel, 2.5, 9.5) },
    { label: 'Handling', value: part(s.turn, 1.8, 3.2) },
    { label: 'Drift length', value: part(1 / s.slide, 0.15, 0.68) },
    { label: 'Drift charge', value: part(s.charge, 0.6, 1.5) },
    { label: 'Boost time', value: part(s.boostTime, 0.4, 1.6) },
    { label: 'Weight', value: part(Math.log(s.kilos), 1.6, 5.4), note: s.kilos + ' kg' },
  ];
}

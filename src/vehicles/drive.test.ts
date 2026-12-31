import { describe, expect, it } from 'vitest';
import { vehicleNames } from './garage';
import { aim, chase, controls, cruise, drive, parked, settle, speedOf, tierOf, type Controls, type Ground } from './drive';
import { ratings, specs, type Spec } from './specs';

const field: Ground = { open: () => true };
const go: Controls = { gas: 1, steer: 0, drift: false };
// Cars are coming later. The same code must already carry one.
const car: Spec = { top: 24, reverse: 5, accel: 9, brake: 16, coast: 1.5, turn: 1.9, grip: 10, slide: 1.8, charge: 1, boostTime: 1, boost: 1.25, kilos: 1100, lean: -0.15 };
const all: [string, Spec][] = [...vehicleNames.map((v): [string, Spec] => [v, specs[v]]), ['car', car]];

function run(spec: Spec, c: Controls | ((t: number) => Controls), seconds: number, fps = 60, ground = field) {
  const p = { x: 0, z: 0, yaw: 0 },
    d = parked();
  for (let i = 0; i < Math.round(seconds * fps); i++) drive(p, d, spec, typeof c === 'function' ? c(i / fps) : c, 1 / fps, ground);
  return { p, d, speed: speedOf(d) };
}

describe.each(all)('%s', (_, spec) => {
  it('builds up speed, coasts, brakes to a stop and then reverses', () => {
    const early = run(spec, go, 0.4).speed;
    expect(early).toBeGreaterThan(0.8);
    expect(early).toBeLessThan(spec.top * 0.5);
    expect(run(spec, go, 12).speed).toBeCloseTo(spec.top, 1);

    const coasting = run(spec, (t) => ({ ...go, gas: t < 6 ? 1 : 0 }), 7).speed;
    expect(coasting).toBeGreaterThan(spec.top * 0.55);
    expect(coasting).toBeLessThan(spec.top * 0.95);
    expect(run(spec, (t) => ({ ...go, gas: t < 6 ? 1 : 0 }), 30).speed).toBe(0);

    const stopped = run(spec, (t) => ({ ...go, gas: t < 6 ? 1 : -1 }), 6 + spec.top / spec.brake + 0.1);
    expect(stopped.speed).toBeLessThan(0.01);
    const back = run(spec, { ...go, gas: -1 }, 4);
    expect(back.d.vz).toBeCloseTo(-spec.reverse);
  });
  it('steers right and left, wider when fast, and never spins on the spot', () => {
    expect(run(spec, { gas: 0, steer: 1, drift: false }, 2).p.yaw).toBe(0);
    // Facing +z, right is -x.
    expect(run(spec, { gas: 1, steer: 1, drift: false }, 1).p.x).toBeLessThan(-0.1);
    expect(run(spec, { gas: 1, steer: -1, drift: false }, 1).p.x).toBeGreaterThan(0.1);
    const radius = (gas: number) => {
      const { p, d, speed } = run(spec, { gas, steer: 1, drift: false }, 10);
      const yaw = p.yaw;
      drive(p, d, spec, { gas, steer: 1, drift: false }, 1 / 60, field);
      return speed / (Math.abs(p.yaw - yaw) * 60);
    };
    expect(radius(1)).toBeGreaterThan(radius(0.35) * 1.5);
  });
  it('drifts, charges up and gets a boost on release', () => {
    const drift = (t: number): Controls => ({ gas: 1, steer: t < 5 ? 0 : 1, drift: t >= 5 && t < 6.8 });
    const mid = run(spec, drift, 6.7);
    expect(mid.d.drift).toBe(1);
    expect(tierOf(mid.d)).toBeGreaterThanOrEqual(2);
    expect(mid.speed).toBeGreaterThan(spec.top * 0.6);
    const slip = Math.atan2(mid.d.vx, mid.d.vz) - mid.p.yaw;
    expect(Math.abs(Math.atan2(Math.sin(slip), Math.cos(slip)))).toBeGreaterThan(0.2);
    const out = run(spec, (t) => ({ ...drift(t), steer: t < 5 || t > 6.8 ? 0 : 1 }), 7.5);
    expect(out.d.boost).toBeGreaterThan(0);
    expect(out.speed).toBeGreaterThan(spec.top * 1.02);
  });
  it('handles the same at every frame rate', () => {
    const lap = (t: number): Controls => ({ gas: t < 6 ? 1 : -0.5, steer: Math.sin(t), drift: t > 3 && t < 4.5 });
    const [a, b, c] = [30, 60, 144].map((fps) => run(spec, lap, 7, fps));
    for (const other of [a, c]) expect(Math.hypot(other.p.x - b.p.x, other.p.z - b.p.z)).toBeLessThan(1.2);
  });
});

describe('walls', () => {
  // A wall along the road at x = -3, and one across it at z = 40.
  const street: Ground = { open: (x, z) => x > -3 && z < 40 };
  it('slides along when grazed and barely slows', () => {
    const { p, speed } = run(specs.gaida, (t) => ({ gas: 1, steer: t > 1 && t < 1.25 ? 1 : 0, drift: false }), 3.2, 60, street);
    expect(p.x).toBeGreaterThan(-3);
    expect(p.x).toBeLessThan(-2);
    expect(speed).toBeGreaterThan(specs.gaida.top * 0.7);
  });
  it('stops at a wall straight ahead and can back away', () => {
    const hit = run(specs.gaida, go, 8, 60, street);
    expect(hit.p.z).toBeLessThan(40);
    expect(hit.p.z).toBeGreaterThan(38);
    const away = run(specs.gaida, (t) => ({ ...go, gas: t < 8 ? 1 : -1 }), 11, 60, street);
    expect(away.p.z).toBeLessThan(hit.p.z - 1.5);
  });
});

describe('each bike has its own feel', () => {
  const after = (spec: Spec, seconds: number) => run(spec, go, seconds).speed;
  it('Rani starts quickest of the bicycles and Hawa ends faster; the Gaida beats both', () => {
    expect(after(specs.rani, 1)).toBeGreaterThan(after(specs.hawa, 1));
    expect(after(specs.hawa, 12)).toBeGreaterThan(after(specs.rani, 12) + 1.5);
    expect(after(specs.gaida, 1)).toBeGreaterThan(after(specs.rani, 1) + 1);
  });
  it('drifts are short on Rani, longer on Hawa and longest on the Gaida', () => {
    const drift = (t: number): Controls => ({ gas: 1, steer: t < 6 ? 0 : 1, drift: t >= 6 && t < 7.2 });
    // How far it slides sideways while drifting for the same time.
    const slid = (spec: Spec) => {
      const p = { x: 0, z: 0, yaw: 0 },
        d = parked();
      let far = 0;
      for (let i = 0; i < 7.2 * 60; i++) {
        drive(p, d, spec, drift(i / 60), 1 / 60, field);
        if (d.drift) far += Math.abs(d.vz * Math.sin(p.yaw) - d.vx * Math.cos(p.yaw)) / 60;
      }
      return { far, tier: tierOf(d), charge: d.charge };
    };
    const [rani, hawa, gaida] = [specs.rani, specs.hawa, specs.gaida].map(slid);
    expect(hawa.far).toBeGreaterThan(rani.far * 1.3);
    expect(gaida.far).toBeGreaterThan(hawa.far * 1.2);
    expect(rani.charge).toBeGreaterThan(hawa.charge * 1.2);
  });
  it('a heavy one keeps more speed when it scrapes a wall', () => {
    const wall: Ground = { open: (x) => x > -3 };
    const kept = (kilos: number) => run({ ...specs.gaida, kilos }, (t) => ({ gas: t < 2 ? 1 : 0, steer: t > 1.6 && t < 2 ? 1 : 0, drift: false }), 3.2, 60, wall).speed;
    expect(kept(200)).toBeGreaterThan(kept(5));
  });
  it('steers the front wheel with the bar, counter-steers in a drift, and lands with a squash', () => {
    expect(run(specs.rani, { gas: 0.3, steer: 1, drift: false }, 1).d.wheel).toBeLessThan(-0.2);
    const drifting = run(specs.gaida, (t) => ({ gas: 1, steer: t < 5 ? 0 : 1, drift: t >= 5 }), 6);
    expect(drifting.d.drift).toBe(1);
    expect(drifting.d.wheel).toBeGreaterThan(0.1);
    expect(run(specs.gaida, (t) => ({ gas: 1, steer: t < 5 ? 0 : 1, drift: t >= 5 }), 5.22).d.squash).toBeGreaterThan(0);
  });
  it('shows honest bars in the shop', () => {
    for (const bike of vehicleNames) for (const r of ratings(bike)) expect(r.value).toBeGreaterThan(0), expect(r.value).toBeLessThanOrEqual(1);
    const bar = (bike: 'rani' | 'hawa', label: string) => ratings(bike).find((r) => r.label === label)!.value;
    expect(bar('rani', 'Handling')).toBeGreaterThan(bar('hawa', 'Handling'));
    expect(bar('hawa', 'Drift length')).toBeGreaterThan(bar('rani', 'Drift length'));
  });
});

it('starts from rest after a taxi ride moves the player', () => {
  const p = { x: 0, z: 0, yaw: 0 },
    d = parked();
  for (let i = 0; i < 200; i++) drive(p, d, specs.gaida, go, 1 / 60, field);
  p.x = 500;
  drive(p, d, specs.gaida, { ...go, gas: 0 }, 1 / 60, field);
  expect(speedOf(d)).toBe(0);
});
it('keeps only the speed a crowd allowed', () => {
  const p = { x: 0, z: 0.01, yaw: 0 },
    d = { ...parked(), vz: 10 };
  settle(p, { x: 0, z: 0 }, d, 0.1);
  expect(speedOf(d)).toBeCloseTo(0.1);
});
it('drives itself to a spot, even one behind it, and stops', () => {
  for (const to of [{ x: 0, z: 20 }, { x: 6, z: -9 }, { x: -2, z: -1 }]) {
    const p = { x: 0, z: 0, yaw: 0 },
      d = parked();
    let t = 0;
    while (Math.hypot(p.x - to.x, p.z - to.z) > 0.6 && t++ < 900) drive(p, d, specs.gaida, aim(p, d, specs.gaida, to), 1 / 60, field);
    expect(t).toBeLessThan(900);
    expect(speedOf(d)).toBeLessThan(4);
  }
});
it('eases into and out of a guided ride', () => {
  const d = parked();
  let left = 60,
    top = 0;
  for (let i = 0; i < 2000 && left > 0; i++) {
    const v = cruise(d, specs.rani, left, 1 / 60);
    d.vz = v;
    left -= v / 60;
    top = Math.max(top, v);
  }
  expect(left).toBeLessThanOrEqual(0);
  expect(top).toBeGreaterThan(7);
  expect(speedOf(d)).toBeLessThan(1.6);
});
it('reads the stick, and leaves the camera alone while looking around', () => {
  expect(controls(0, -1, true, false).gas).toBe(1);
  expect(controls(0, -1, false, false).gas).toBe(0.8);
  expect(controls(0, 1, false, false).gas).toBe(-1);
  const view = { angle: 1 },
    d = parked();
  chase(view, { x: 0, z: 0, yaw: Math.PI }, d, 0.1, true);
  expect(view.angle).toBe(1);
  for (let i = 0; i < 60; i++) chase(view, { x: 0, z: 0, yaw: Math.PI }, d, 0.1, false);
  expect(view.angle).toBeCloseTo(0);
});

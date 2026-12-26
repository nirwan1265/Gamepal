// One simulation step is 1/60 second. Distance follows the centre line in metres.
export const lapLength = 240;
export const finish = lapLength * 2;
export const rails = [52, 158, 292, 398];
export function newRider(lane: number) {
  return { distance: 0, lane, target: lane, jump: 0, stumble: 0, burst: 0, clean: 0, cleared: 0, next: 0, time: 0 };
}
export type Rider = ReturnType<typeof newRider>;
export function leap(r: Rider) {
  if (!r.jump && !r.stumble) r.jump = 0.85;
}
export function boost(r: Rider) {
  if (r.clean >= 2) { r.clean = 0; r.burst = 2.4; }
}
export function advance(r: Rider, dt: number) {
  if (r.distance >= finish) return;
  r.lane += Math.sign(r.target - r.lane) * Math.min(Math.abs(r.target - r.lane), dt * 1.9);
  const speed = (r.stumble > 0 ? 5 : 14 + (r.burst > 0 ? 4 : 0)) / (1 + r.lane * .09);
  r.time += Math.min(dt, (finish - r.distance) / speed);
  r.distance = Math.min(finish, r.distance + dt * speed);
  if (r.distance >= rails[r.next]) {
    if (r.lane < .53) {
      if (r.jump > .13 && r.jump < .72) { r.clean = Math.min(2, r.clean + 1); r.cleared++; }
      else r.stumble = 1.25;
    }
    r.next++;
  }
  r.jump = Math.max(0, r.jump - dt);
  r.stumble = Math.max(0, r.stumble - dt);
  r.burst = Math.max(0, r.burst - dt);
}

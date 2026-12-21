// Keep the thumb inside the rim.
// A dead zone prevents slight vertical drags from nudging the serve target.
export function stickPosition(dx: number, dy: number, travel: number) {
  const scale = travel / Math.max(travel, Math.hypot(dx, dy));
  const x = dx * scale;
  const dead = 0.14;
  const axis = (v: number) => (Math.sign(v) * Math.max(0, Math.abs(v) / travel - dead)) / (1 - dead);
  return { x, y: dy * scale, axis: axis(x), depth: axis(dy * scale) };
}

// A radial dead zone gives diagonal and straight runs the same thumb travel.
// Separate thresholds keep the pace steady as the thumb hovers by the rim.
export function twoSpeedStick(dx: number, dy: number, travel: number, sprinting: boolean) {
  const distance = Math.hypot(dx, dy);
  if (distance <= travel * 0.15) return { axis: 0, depth: 0, sprint: false };
  return {
    axis: dx / distance,
    depth: dy / distance,
    sprint: distance >= travel * (sprinting ? 0.65 : 0.83),
  };
}

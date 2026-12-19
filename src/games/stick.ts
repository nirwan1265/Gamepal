// Keep the thumb inside the rim.
// A dead zone prevents slight vertical drags from nudging the serve target.
export function stickPosition(dx: number, dy: number, travel: number) {
  const scale = travel / Math.max(travel, Math.hypot(dx, dy));
  const x = dx * scale;
  const dead = 0.14;
  const axis = (v: number) => (Math.sign(v) * Math.max(0, Math.abs(v) / travel - dead)) / (1 - dead);
  return { x, y: dy * scale, axis: axis(x), depth: axis(dy * scale) };
}

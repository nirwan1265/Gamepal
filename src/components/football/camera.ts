import { rules, type Match } from '../../games/football/engine';
import pitch from '../../games/football/pitch.json';

export const magnification = 1.82;
const wideWidth = 1.025;
export const perspectiveAt = (z: number) => 1 + (0.13 * z) / rules.width;

// Image and transparent GL surface occupy one plane. Camera transforms apply
// to that plane, keeping the turf, shadows and players locked together.
export function layout(width: number, height: number) {
  const w = width * wideWidth * magnification;
  const h = Math.min(height, width * 0.8) * magnification;
  return {
    width: w,
    height: h,
    ground: (pitch.midfieldY / pitch.height) * h,
    unit: Math.min((w * pitch.lengthScale) / pitch.width, h / 37),
  };
}
export function projectX(x: number, z: number) {
  return (x * perspectiveAt(z) * pitch.lengthScale) / pitch.width;
}

export function openingCamera() {
  return { x: 0, y: 0, zoom: 1 };
}
type Camera = ReturnType<typeof openingCamera>;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

// All offsets are fractions of the viewport. Frame the real ball, including
// rebounds, rather than switching focus to the receiver as soon as a pass starts.
export function follow(camera: Camera, g: Match, dt: number, wide: boolean) {
  const b = g.ball;
  if (wide) Object.assign(camera, openingCamera());
  const framing =
    wide || g.phase === 'kickoff' || g.phase === 'freeKick' || (g.phase === 'goal' && g.delay < 0.95);
  // Include the goal and the shooter while aiming, then track the shot to the net.
  const goal = g.charging ? rules.half : g.flight?.kind === 'shot' ? g.flight.end.x : null;
  const ballX = projectX(b.x, b.z);
  const goalX = goal === null ? ballX : projectX(goal, 0);
  const span = Math.abs(goalX - ballX) * wideWidth;
  const zoom = framing ? 1 : clamp(0.72 / Math.max(span, 0.01), 1, magnification);
  camera.zoom += (zoom - camera.zoom) * (1 - Math.exp(-dt * 5));
  const w = wideWidth * camera.zoom,
    h = camera.zoom;
  const bx = ballX * w;
  const by = ((pitch.midfieldY + b.z * pitch.depthScale) / pitch.height - 0.5) * h;
  const limitX = (w - 1) / 2,
    limitY = (h - 1) / 2;
  const active = g.players[g.selected];
  // Bias toward the controlled defender if the play is getting away from them.
  // Following the carrier's hips also filters out short dribble touches.
  const focus = g.players[g.owner] ?? b;
  const playerX = projectX(active.x, active.z) * w;
  const focusX = (projectX(focus.x, focus.z) * w + bx) * 0.5;
  const targetX =
    goal === null ? focusX + clamp((playerX - focusX) * 0.16, -0.08, 0.08) : (bx + goalX * w) / 2;
  const x = framing ? 0 : clamp(targetX, -limitX, limitX);
  const y = framing ? 0 : clamp(by - 0.14, -limitY, limitY);
  const pan = 1 - Math.exp(-dt * (framing ? 6 : 8));
  camera.x = clamp(camera.x + (x - camera.x) * pan, -limitX, limitX);
  camera.y = clamp(camera.y + (y - camera.y) * pan, -limitY, limitY);
  // Constrain the ball even as the camera pulls back for a free kick in a corner.
  const margin = (camera.zoom - 1) / (magnification - 1);
  const side = 0.48 - 0.1 * margin;
  camera.x = clamp(camera.x, Math.min(limitX, bx - side), Math.max(-limitX, bx + side));
  camera.y = clamp(camera.y, Math.min(limitY, by - 0.47 + 0.08 * margin), Math.max(-limitY, by + 0.22));
  return { left: bx - camera.x + 0.5, top: by - camera.y + 0.5 };
}

import { concrete,skateboard,skatePark } from './skateMesh';
import { height as skateHeight,pitch as skatePitch,shift } from '../games/skate/park';
import { skatePose } from '../games/skate/pose';
import { setPose, type Pose } from '../character/moves';
import { inCameraPath } from './jamalPath';
import type { Frame,Part,Player,Scene } from './scene';

/** New Skate Park on New Road: the park, its four local skaters and the skating player.
 * The meshes are built in the park's plan metres and drawn at park.shift. */
export function skateRenderer(
  { gl, u, draw, upload, look, cast: { player, residents } }: Scene,
  { woodland, monkey }: { woodland: { near: Part; far: Part }[]; monkey: Part },
) {
  const skateProps = upload(skatePark()),
    slab = upload(concrete()),
    boardMesh = upload(skateboard());
  function drawSkater(
    model: Part,
    x: number,
    y: number,
    z: number,
    yaw: number,
    slope: number,
    crouch: number,
    air: number,
    roll: number,
    turn: number,
    end: number,
    lean = 0,
    deck = [0, 0, 0],
    raised = 0,
    ahead = 0,
    body?: Pose,
    shaped = 0,
  ) {
    const [side, up, forward] = deck;
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    gl.uniform4f(u.skating, 1, slope + end, roll, turn);
    draw(boardMesh, x + side * cos + forward * sin, y + 0.14 + up, z - side * sin + forward * cos, 1, yaw);
    gl.uniform4f(u.skating, 2, slope, crouch, air);
    setPose(gl, u, body, shaped);
    draw(model, x + ahead * sin, y + 0.14 + raised, z + ahead * cos, 0.36, yaw + lean * 0.15);
    setPose(gl, u);
    gl.uniform4f(u.skating, 0, 0, 0, 0);
  }
  return {
    park({ cam, p, time }: Frame) {
      const { x: sx, z: sz } = shift;
      if (Math.hypot(cam.x - 38 - sx, cam.z + 6 - sz) < 94) {
        const locals = [
          [22, -22, 5.3, 5.1],
          [37, -21, 6.6, 3.4],
          [48, 16, 6.05, 8],
          [26, 18, 2.8, 6.45],
        ].map(([cx, cz, rx, rz], i) => {
          const a = time * (1.05 - i * 0.09) + i;
          const x = sx + cx + rx * Math.sin(a),
            z = sz + cz + rz * Math.cos(a);
          const hidden = Math.hypot(x - p.x, z - p.z) < 1.1 || inCameraPath(cam, p, x, z, 0.74);
          return { x: hidden ? -100 : x, z, rx, rz, a };
        });
        gl.uniform4f(u.bowlRiders, locals[0].x, locals[0].z, locals[1].x, locals[1].z);
        gl.uniform4f(u.streetRiders, locals[2].x, locals[2].z, locals[3].x, locals[3].z);
        gl.uniform1f(u.surface, 10);
        draw(slab, sx, 0, sz);
        gl.uniform1f(u.surface, 11);
        draw(skateProps, sx, 0, sz);
        gl.uniform1f(u.surface, 0);
        // Trees behind the far fence and along the corner by the statue.
        for (let i = 0; i < 28; i++) {
          if (i >= 13 && i < 21) continue;
          const x = sx + (i < 13 ? 66 + (i % 2) * 2 : 16 + 6.4 * ((i-13)%8));
          const z = sz + (i < 13 ? 29 - 5.8 * i : 35+(i%2)*2);
          draw(woodland[i % 3].far, x, 0, z, 1.25 + 0.2 * (i % 3), i);
        }
        for (const [i, z] of [0, 6].entries()) {
          draw(monkey, sx + 14, 5.64, sz + z, 0.65, i ? -0.5 : 0.5);
        }
        for (const [i, { x, z, rx, rz, a }] of locals.entries()) {
          if (x < 0) continue;
          const yaw = Math.atan2(rx * Math.cos(a), -rz * Math.sin(a));
          const air = i === 3 ? Math.max(0, 1.5 - 15 * Math.sin(a) ** 2) : 0;
          drawSkater(
            residents[i],
            x,
            skateHeight(x, z) + air,
            z,
            yaw,
            skatePitch(x, z, yaw),
            0.25 + 0.18 * Math.sin(3 * a),
            air,
            0,
            0,
            0,
          );
        }
      }
    },
    rider(p: Player, time: number) {
      const r = p.skate!;
      const pose = skatePose(r, skatePitch(p.x, p.z, p.yaw));
      gl.uniform3f(u.skateStunt, pose.invert, pose.axisTilt, pose.stand);
      gl.uniform4f(u.skateGrab, pose.hand, pose.reach, pose.gripX, pose.gripZ);
      gl.uniform4f(u.skateFeet, pose.flick, pose.liftFeet, pose.bank, look.height / 170);
      drawSkater(
        player,
        pose.x,
        pose.y,
        pose.z,
        pose.yaw,
        pose.pitch,
        r.mode === 'bail'
          ? 1.8
          : (r.charge * 0.62 + 0.32 + Math.min(0.12, r.speed * 0.012) * Math.sin(time * 6)) * (1 - pose.straight),
        pose.air * (1 - pose.straight),
        pose.roll,
        pose.turn,
        pose.end,
        r.balance,
        pose.deck,
        pose.raised,
        pose.ahead,
        pose.body,
        pose.shaped,
      );
      gl.uniform4f(u.skateGrab, 0, 0, 0, 0);
      gl.uniform4f(u.skateFeet, 0, 0, 0, 0);
      gl.uniform3f(u.skateStunt, 0, 0, 0);
    },
  };
}

// Seconds from the plant. The hips carry the player's court position through the slide.
export const diveTime = 0.84;
export const landing = 0.3;
export const digWindow = 0.46;

export function diveSpeed(remaining: number) {
  const t = diveTime - remaining;
  // Accelerate off the planted foot, coast during flight, then lose speed to the floor.
  if (t < landing) return Math.min(7.3, 78 * t);
  return Math.max(0, 7.3 - (t - landing) * 34);
}

// Torso and thigh angles are measured forward from upright, arm relative to torso.
// Negative thigh angles bring the knees forward under the hips.
const poses = [
  // time, lean, hip drop, thigh, knee, arm, elbow, weight
  [0, 0.068, 0, 0, 0, -0.28, 0.58, 0],
  [0.07, 0.56, 0.25, -0.57, 1.1, -1.48, 0.33, 0.46],
  [0.15, 1.18, 0.41, 0.79, 0.69, -2.52, 0.15, 0.9],
  [0.22, 1.45, 0.7, 1.38, 0.53, -2.72, 0.09, 1],
  [landing, 1.55, 1.1, 1.47, 0.51, -2.84, 0.06, 1],
  [0.37, 1.49, 1.08, 1.47, 0.26, -2.77, 0.12, 1],
  [0.46, 1.46, 1.05, 1.39, 0.28, -2.68, 0.21, 1],
  [0.56, 1.23, 0.84, 0.64, 1.24, -1.55, 0.93, 0.92],
  [0.67, 0.88, 0.52, -0.62, 1.56, -1.18, 0.46, 0.6],
  [0.76, 0.39, 0.14, -0.35, 0.81, -0.46, 0.55, 0.21],
  [diveTime, 0.068, 0, 0, 0, -0.28, 0.58, 0],
] as const;

export function divePose(remaining: number) {
  const t = Math.max(0, diveTime - remaining);
  let i = 1;
  while (i < poses.length - 1 && t > poses[i][0]) i++;
  const a = poses[i - 1],
    b = poses[i];
  const f = Math.min(1, (t - a[0]) / (b[0] - a[0]));
  const blend = (k: number) => a[k] + (b[k] - a[k]) * f * f * (3 - 2 * f);
  return {
    lean: blend(1),
    drop: blend(2),
    thigh: blend(3),
    knee: blend(4),
    arm: blend(5),
    elbow: blend(6),
    weight: blend(7),
  };
}

// The thumbstick and arrows use the same eight directions. Positive Y means forward.
export const buttons = {
  KeyW: 'Manual',
  KeyA: 'Flip',
  KeyD: 'Grab',
  KeyS: 'Jump',
} as const;
export type Button = (typeof buttons)[keyof typeof buttons];
export const combos = {
  '': ['Kickflip', 'Indy', '50-50'],
  '↑': ['Impossible', 'Weddle', 'Nosegrind'],
  '↓': ['Pop Shuvit', 'Tailgrab', '5-0'],
  '←': ['Tre Flip', 'Melon', 'Boardslide'],
  '→': ['Heelflip', 'Stalefish', 'Lipslide'],
  '↑←': ['Hardflip', 'Method', 'Crooked'],
  '↑→': ['Inward Heelflip', 'Nosegrab', 'Overcrook'],
  '↓←': ['Varial Kickflip', 'Japan Air', 'Feeble'],
  '↓→': ['Varial Heelflip', 'Christ Air', 'Smith'],
} as const;
export type Direction = keyof typeof combos;
export type Grab = (typeof combos)[Direction][1];
export type Grind = (typeof combos)[Direction][2];
export type Manual = 'Manual' | 'Nose Manual';
export const directions = Object.keys(combos) as Direction[];
export const windows = {
  direction: 0.12,
  manual: 0.25,
  revert: 0.2,
  rail: 0.15,
  doubleTap: 0.26,
  special: 0.65,
};

export function inputState() {
  return {
    held: '' as Direction,
    buffer: '' as Direction,
    until: 0,
    axis: '',
    lastCardinal: '',
    cardinalAt: -1,
    motion: '',
    motionUntil: -1,
    lastY: '',
    lastTap: -1,
    flipDown: false,
  };
}

type Input = ReturnType<typeof inputState>;
export function direction(input: Input, time: number) {
  return time < input.until ? input.buffer : input.held;
}

// Capture changes between animation frames as well as continuous stick samples.
// Releasing one key of a diagonal keeps the chord intact for the buffer window.
export function sample(input: Input, time: number, x: number, y: number): Manual | null {
  const vertical = y > 0.33 ? '↑' : y < -0.33 ? '↓' : '';
  const horizontal = x > 0.33 ? '→' : x < -0.33 ? '←' : '';
  const next = (vertical + horizontal) as Direction;
  const old = input.held;
  // Ignore the diagonal crossing during a sweep. Keep the eight-way
  // held direction below for regular flips, grabs and grinds.
  const axis = Math.abs(x) > Math.abs(y) * 1.1 ? horizontal : Math.abs(y) > Math.abs(x) * 1.1 ? vertical : '';
  if (!next) input.axis = '';
  if (axis && axis !== input.axis) {
    input.motion =
      time - input.cardinalAt <= windows.special && axis !== input.lastCardinal
        ? input.lastCardinal + axis
        : '';
    input.motionUntil = input.cardinalAt + windows.special;
    input.lastCardinal = input.axis = axis;
    input.cardinalAt = time;
  }
  if (old === next) return null;
  input.held = next;
  if (next && !old.includes(next)) {
    input.until = 0;
  } else if (time >= input.until) {
    input.buffer = old;
    input.until = time + windows.direction;
  }
  if (!vertical || old.includes(vertical)) return null;
  const pair = input.lastY && input.lastY !== vertical && time - input.lastTap <= windows.manual;
  input.lastTap = time;
  input.lastY = pair ? '' : vertical;
  return pair ? (vertical === '↑' ? 'Manual' : 'Nose Manual') : null;
}

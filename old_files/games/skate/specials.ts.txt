// Listed in priority order for the charge-meter shortcut. Heights are metres
// of board clearance above the local surface, times are in seconds.
export const airMoves = [
  { name: 'The 900', motion: '→↓', button: 'Grab', height: 3.5, vert: true, duration: 1.12, points: 9000 },
  { name: 'McTwist', motion: '↓→', button: 'Grab', height: 3, vert: true, duration: 0.93, points: 5000 },
  {
    name: 'Misty Flip',
    motion: '↑→',
    button: 'Grab',
    height: 2.2,
    vert: false,
    duration: 0.76,
    points: 4500,
  },
  {
    name: 'Ghetto Bird',
    motion: '↓←',
    button: 'Flip',
    height: 1.8,
    vert: false,
    duration: 0.62,
    points: 3500,
  },
] as const;
export type AirMove = (typeof airMoves)[number];
export const darkslide = { name: 'Darkslide', motion: '↑↓', points: 3000, instability: 2 } as const;
export const handstand = {
  name: 'Handstand Manual',
  motion: '↑↓',
  points: 2500,
  duration: 0.32,
  instability: 1.65,
} as const;
export const meter = { full: 4000, grace: 3, drain: 5 };

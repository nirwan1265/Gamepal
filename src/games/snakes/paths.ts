import { cellPosition, type Jump } from './engine';

export type Point = [x: number, y: number];
export const CELL = 48;
export const BOARD_WIDTH = CELL * 10;
export const START_HEIGHT = 40;
export const HEAD_MOVE_MS = 380;

export function squareCenter(square: number, finish: number): Point {
  if (square === 0) return [CELL / 2, finish / 10 * CELL + START_HEIGHT / 2];
  const [col, row] = cellPosition(square, finish);
  return [(col + 0.5) * CELL, (row + 0.65) * CELL];
}

// Board art and token animation use the same curve.
export function connectionPath(jump: Jump, finish: number): Point[] {
  const [x1, y1] = squareCenter(jump.from, finish);
  const [x2, y2] = squareCenter(jump.to, finish);
  if (jump.to > jump.from) return [[x1, y1], [x2, y2]];

  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const steps = Math.ceil(length / 7);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const wave = 10 * Math.sin(t * Math.PI * 4) * Math.sin(t * Math.PI);
    return [x1 + dx * t - dy / length * wave, y1 + dy * t + dx / length * wave];
  });
}

export function jumpPath(jump: Jump, from: number, finish: number): Point[] {
  const points = connectionPath(jump, finish);
  if (from !== jump.from) points.unshift(squareCenter(from, finish));
  return points;
}

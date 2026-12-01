import { SQUARES, type Color } from 'chess.js';
import type { Bounds } from '../handLayout';

export function chessSquareAt(point: { x: number; y: number }, board: Bounds, bottom: Color) {
  const col = Math.floor(8 * (point.x - board.x) / board.w);
  const row = Math.floor(8 * (point.y - board.y) / board.h);
  if (col < 0 || col >= 8 || row < 0 || row >= 8) return;
  const index = row * 8 + col;
  return SQUARES[bottom === 'w' ? index : 63 - index];
}

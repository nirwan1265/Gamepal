export type DiscardSpot = { x: number; y: number };
type Bounds = { x: number; y: number; width: number; height: number };

export const middleDiscardSpot: DiscardSpot = { x: 0.5, y: 0.55 };

export const discardSpots = [
  { label: 'Left', x: 0.22, y: 0.48 },
  { label: 'Center', ...middleDiscardSpot },
  { label: 'Right', x: 0.78, y: 0.48 },
] as const;

export function discardSpotAt(bounds: Bounds, point: DiscardSpot): DiscardSpot | undefined {
  if (bounds.width <= 0 || bounds.height <= 0) return;
  const x = (point.x - bounds.x) / bounds.width;
  const y = (point.y - bounds.y) / bounds.height;
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) return;
  // Keep a full card inside the felt even near its edges.
  const padX = Math.min(0.48, 31 / bounds.width);
  const padY = Math.min(0.48, 37 / bounds.height);
  return { x: Math.max(padX, Math.min(1 - padX, x)), y: Math.max(padY, Math.min(1 - padY, y)) };
}

export function seatDiscardSpot(seat: number, tosses: number): DiscardSpot {
  const spot = discardSpots[(seat + tosses) % discardSpots.length];
  return { x: spot.x, y: spot.y };
}

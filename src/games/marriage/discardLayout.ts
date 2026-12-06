export type DiscardSpot = { x: number; y: number };
export type DiscardLanding = { point: DiscardSpot; angle?: number; recipient?: number };
type SeatCorner = 'upperLeft' | 'upperRight' | 'lowerLeft' | 'lowerRight';
type Bounds = { x: number; y: number; width: number; height: number };

export const firstDiscardSpot: DiscardSpot = { x: 0.66, y: 0.51 };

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

export function tossToward(recipient: number, random = Math.random): DiscardLanding {
  return { recipient, point: { x: (random() - 0.5) * 0.24, y: (random() - 0.5) * 0.14 }, angle: (random() - 0.5) * 22 };
}

const opponentCorners: Readonly<Record<number, readonly SeatCorner[]>> = {
  2: ['upperLeft'],
  3: ['lowerLeft', 'lowerRight'],
  4: ['lowerLeft', 'upperLeft', 'lowerRight'],
  5: ['lowerLeft', 'upperLeft', 'upperRight', 'lowerRight'],
};

export function marriageSeatCorner(seat: number, viewer: number, count: number): SeatCorner | undefined {
  return opponentCorners[count]?.[(seat - viewer + count) % count - 1];
}

const landingByCorner: Readonly<Record<SeatCorner, DiscardSpot>> = {
  upperLeft: { x: 0.32, y: 0.29 }, upperRight: { x: 0.68, y: 0.29 },
  lowerLeft: { x: 0.22, y: 0.64 }, lowerRight: { x: 0.78, y: 0.64 },
};

export function discardPosition(landing: DiscardLanding, viewer: number, seats: number, wide: boolean): DiscardSpot {
  const { point, recipient } = landing;
  if (recipient === undefined) return point;
  const seat = (recipient - viewer + seats) % seats;
  if (!seat) return { x: 0.5 + point.x, y: 0.76 + point.y };
  const corner = wide ? marriageSeatCorner(recipient, viewer, seats) : undefined;
  if (corner) return { x: landingByCorner[corner].x + point.x, y: landingByCorner[corner].y + point.y };
  return { x: (seat - 0.5) / (seats - 1) + point.x, y: 0.31 + point.y };
}

/** Keep automatic tosses away from the stock and the Dubli button on short tables. */
export function clearStockArea(point: DiscardSpot, width: number, height: number): DiscardSpot {
  if (height < 330 && Math.abs(point.y - 0.5) * height < 70 && Math.abs(point.x - 0.5) * width < 62) {
    return { ...point, x: 0.5 + (64 + Math.abs(point.x - 0.5) * width * 0.45) / width };
  }
  return point;
}

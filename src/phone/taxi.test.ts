import { describe, expect, it } from "vitest";
import { fare, rideTime, taxiStops, walkable } from "./taxi";
import { spendCoins } from "../arcade/shop";

describe("taxi", () => {
  it("charges a flat 100 coins wherever you go", () => {
    expect(fare(10)).toBe(100);
    expect(fare(5000)).toBe(100);
  });
  it("skips spots in walking distance and caps the ride time", () => {
    expect(walkable(10)).toBe(true);
    expect(walkable(40)).toBe(false);
    expect(rideTime(99999)).toBe(3200);
    expect(new Set(taxiStops.map((t) => t.key)).size).toBe(taxiStops.length);
  });
  it("spends coins only when there are enough", () => {
    const w = { coins: 100 } as Parameters<typeof spendCoins>[0];
    expect(spendCoins(w, 60).coins).toBe(40);
    expect(spendCoins(w, 160)).toBe(w);
    expect(spendCoins(w, -5)).toBe(w);
  });
});

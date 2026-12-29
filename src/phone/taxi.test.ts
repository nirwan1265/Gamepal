import { describe, expect, it } from "vitest";
import { fare, rideTime, taxiStops, walkable } from "./taxi";
import { spendCoins } from "../arcade/shop";

describe("taxi", () => {
  it("charges 50 to 300 coins, rising with distance", () => {
    expect(fare(0)).toBe(50);
    expect(fare(200)).toBe(90);
    expect(fare(5000)).toBe(300);
    for (let m = 0; m < 1000; m += 37)
      expect(fare(m + 37)).toBeGreaterThanOrEqual(fare(m));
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

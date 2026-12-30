import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { earnCoins, initialWallet } from "../arcade/shop";
import { games } from "../data/games";
import { canWalk } from "../kathmandu/hill";
import {
  accept,
  decline,
  finish,
  friendNames,
  friends,
  gameNames,
  giveUp,
  initialFriends,
  lineFor,
  meetSpots,
  miss,
  nextCaller,
  offersFrom,
  openingStep,
  pickErrand,
  playedIt,
  readFriends,
  settle,
  venues,
  visited,
  type FriendsState,
  type Step,
} from "./friends";
import { meetupAt, metUp } from "./meetups";

const stats = (solo: number) => ({ ludo: { played: solo, solo, wins: 0, spent: 0, net: 0, wagered: 0 } });
const ludo = offersFrom("Dolma").find((o) => o.target === "ludo")!;

describe("phone friends", () => {
  it("asks only for real games and places, for 500 or 1000 coins", () => {
    for (const who of friendNames)
      for (const o of offersFrom(who)) {
        expect([500, 1000]).toContain(o.reward);
        if (o.kind !== "game") continue;
        expect(games.some((g) => g.slug === o.target), o.target).toBe(true);
        expect(existsSync(`app/play/${o.target}.tsx`), o.target).toBe(true);
        expect(gameNames[o.target]).toBeTruthy();
      }
  });
  it("picks a new request each time and never the place you are in", () => {
    for (let i = 0; i < 300; i++) {
      const o = pickErrand({ ...initialFriends, last: "ludo" }, "Dolma", "Soltini Casino");
      expect(["ludo", "Soltini Casino"]).not.toContain(o.target);
    }
    const kinds = new Set(Array.from({ length: 200 }, () => pickErrand(initialFriends, "Gaurav", "").kind));
    expect(kinds.size).toBe(3);
  });
  it("has something to say at every step, and every reply leads somewhere", () => {
    const steps: Step[] = ["hello", "ask", "yes", "no", "busy", "remind", "other", "resting"];
    for (const who of friendNames)
      for (const errand of offersFrom(who))
        for (const step of steps) {
          const line = lineFor(step, who, errand, "Jamal turn");
          expect(line.say.length).toBeGreaterThan(5);
          for (const r of line.replies) expect(["end", ...steps]).toContain(r.to);
        }
    expect(lineFor("ask", "Dolma", ludo, "").say).toContain("1,000 coins");
  });
  it("counts a game only when one more solo game is finished after saying yes", () => {
    const s = accept(initialFriends, ludo, stats(3));
    expect(playedIt(s.errand, stats(3))).toBe(false);
    expect(playedIt(s.errand, stats(4))).toBe(true);
    expect(playedIt(accept(initialFriends, ludo, {}).errand, {})).toBe(false);
    expect(playedIt(finish(s).errand, stats(4))).toBe(false);
  });
  it("counts a visit only in the right place", () => {
    const casino = offersFrom("Gaurav").find((o) => o.target === "Soltini Casino")!;
    const s = accept(initialFriends, casino, {});
    expect(visited(s.errand, "Rosie")).toBe(false);
    expect(visited(s.errand, "Soltini Casino")).toBe(true);
  });
  it("pays once, then the friend rests before asking again", () => {
    const owed = finish(accept(initialFriends, ludo, {}));
    expect(finish(owed)).toBe(owed);
    expect(giveUp(owed, 0)).toBe(owed);
    const paid = settle(owed, 1000);
    expect(paid.errand).toBeUndefined();
    expect(paid.helped.Dolma).toBe(1);
    expect(settle(paid, 2000)).toBe(paid);
    expect(openingStep(paid, "Dolma", 2000)).toBe("resting");
    expect(openingStep(paid, "Dolma", 1000 + 6 * 60_000)).toBe("hello");
    expect(earnCoins(initialWallet, 500).coins).toBe(initialWallet.coins + 500);
    for (const bad of [0, -5, 1.5, NaN]) expect(earnCoins(initialWallet, bad)).toBe(initialWallet);
  });
  it("leaves you alone when busy, resting or on do not disturb", () => {
    expect(nextCaller({ ...initialFriends, quiet: true }, 0)).toBeUndefined();
    expect(nextCaller(accept(initialFriends, ludo, {}), 0)).toBeUndefined();
    let s: FriendsState = initialFriends;
    for (const who of friendNames) s = decline(s, who, 0);
    expect(nextCaller(s, 60_000)).toBeUndefined();
    expect(nextCaller(s, 6 * 60_000)).toBeDefined();
    expect(miss(initialFriends, "Subhash", 5).missed).toEqual([{ who: "Subhash", at: 5 }]);
  });
  it("reads saves safely and takes the reward from the offer, not the save", () => {
    expect(readFriends(null)).toEqual({ ...initialFriends, errand: undefined, last: undefined });
    expect(readFriends("{oops")).toBe(initialFriends);
    const saved = accept(initialFriends, ludo, stats(2));
    expect(readFriends(JSON.stringify(saved)).errand).toEqual(saved.errand);
    const cheat = { ...saved, errand: { ...saved.errand, reward: 999999 } };
    expect(readFriends(JSON.stringify(cheat)).errand!.reward).toBe(1000);
    expect(readFriends(JSON.stringify({ errand: { who: "Nobody", kind: "game", target: "ludo" } })).errand).toBeUndefined();
  });
  it("puts each waiting friend on open ground beside the stop you arrive at", () => {
    for (const { target } of meetSpots) {
      const m = meetupAt(target)!;
      expect(m, target).toBeDefined();
      expect(canWalk(m.x, m.z)).toBe(true);
      expect(metUp(m, m.stop), target).toBe(true);
    }
    expect(venues.length + meetSpots.length).toBeGreaterThan(8);
    expect(Object.keys(friends)).toEqual([...friendNames]);
  });
});

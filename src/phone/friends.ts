// The player's friends on the phone: who they are, what they ask for and what they say.
// These are computer characters, not other players. Everything here is plain data and
// pure functions; FriendsProvider keeps the state and FriendCalls draws the calls.
import { emptyStats } from "../arcade/progress";

/** Each friend is one of the table characters, so the same person sits at a game table. */
export const friendNames = [
  "Dolma",
  "Gaurav",
  "Sudikshya",
  "Subhash",
] as const;
export type FriendName = (typeof friendNames)[number];

type Friend = {
  about: string;
  games: string[];
  hello: string[];
  thanks: string;
  /** The colour behind them on a video call. */
  backdrop: string;
};
export const friends: Record<FriendName, Friend> = {
  Dolma: {
    about: "Runs a tea shop. Never loses at Baghchal.",
    games: ["baghchal", "jutpatti", "ludo", "marriage"],
    hello: [
      "Namaste! Have you eaten?",
      "Ah, there you are! I just made fresh chiya.",
    ],
    thanks: "You’re a good one. Dhanyabaad!",
    backdrop: "#7a4a5e",
  },
  Gaurav: {
    about: "Wears his topi everywhere. Serious about cards.",
    games: ["call-break", "flash", "chess", "dhumbal"],
    hello: ["Namaste, sathi! K cha?", "Oho! You picked up. Sanchai?"],
    thanks: "I knew I could count on you. Dhanyabaad, sathi!",
    backdrop: "#2f5f6d",
  },
  Sudikshya: {
    about: "Knows every shop in Ason. Always early.",
    games: ["carrom", "ludo", "snakes-and-ladders", "jutpatti"],
    hello: ["Hi hi! Can you see me? K cha?", "Finally! I have been calling everyone."],
    thanks: "Yay! You’re the best!",
    backdrop: "#8a3f4c",
  },
  Subhash: {
    about: "Football in the morning, momo in the evening.",
    games: ["football", "table-tennis", "volleyball", "carrom"],
    hello: ["Oi! K cha, champion?", "Hey hey! Are you free or pretending?"],
    thanks: "Legend! That was fun.",
    backdrop: "#8a6420",
  },
};
export const isFriend = (name: unknown): name is FriendName =>
  friendNames.includes(name as FriendName);

/** Longer games pay more. */
const longGames = ["call-break", "ludo", "football", "marriage"];
export const gameNames: Record<string, string> = {
  baghchal: "Baghchal",
  jutpatti: "Joot Paati",
  ludo: "Ludo",
  marriage: "Marriage",
  "call-break": "Call Break",
  flash: "Flash",
  chess: "Chess",
  dhumbal: "Dhumbal",
  carrom: "Carrom",
  "snakes-and-ladders": "Snakes & Ladders",
  football: "football",
  "table-tennis": "table tennis",
  volleyball: "volleyball",
};

/** Indoor worlds a friend can wait in. `target` is the `place` each world gives useWorld. */
export const venues = [
  {
    target: "Soltini Casino",
    reward: 1000,
    ask: "I’m at the Soltini Casino and I feel lucky. Come and join me!",
  },
  {
    target: "Rosie",
    reward: 500,
    ask: "I’ve got a table at Rosie Snooker & Pool. Come over!",
  },
  {
    target: "Gamepal Clothing",
    reward: 500,
    ask: "I’m at Gamepal Clothing and I can’t choose. Come and help me!",
  },
];
/** Spots in Kathmandu where a friend can stand. `target` is the stop's name in Places. */
export const meetSpots = [
  { target: "Kal Bhairav", reward: 500, ask: "Come and meet me at Kal Bhairav!" },
  { target: "Mahankal Temple", reward: 1000, ask: "I’m lighting a lamp at Mahankal. Come and meet me!" },
  { target: "Rani Pokhari", reward: 500, ask: "The pond looks so nice today. Meet me at Rani Pokhari!" },
  { target: "Ason Chowk", reward: 500, ask: "I’m shopping in Ason and I need two more hands. Come!" },
  { target: "New Road Gate", reward: 1000, ask: "Meet me at the New Road Gate. I’ll wait right there!" },
  { target: "Bishal Bazar", reward: 500, ask: "I’m outside Bishal Bazar. Come quickly!" },
  { target: "Indra Chowk", reward: 500, ask: "I’m at Indra Chowk. Come and say hello!" },
  { target: "Army Gate", reward: 1000, ask: "I’m across from the army gate. Come and meet me!" },
];

export type Errand = {
  who: FriendName;
  kind: "game" | "visit" | "meet";
  /** A game's slug, a world's name or a meeting spot. */
  target: string;
  reward: number;
  /** For games: solo games of this kind already played when the errand began. */
  played?: number;
  /** Finished, and the coins still have to reach the wallet. */
  owed?: boolean;
};
export type FriendsState = {
  errand?: Errand;
  /** Errands finished with each friend. */
  helped: Partial<Record<FriendName, number>>;
  /** When each friend is next in the mood to ask for something. */
  restUntil: Partial<Record<FriendName, number>>;
  /** Calls you did not answer, newest first. */
  missed: { who: FriendName; at: number }[];
  /** Do not disturb: nobody calls you. */
  quiet: boolean;
  /** What was asked last, so that the next one is different. */
  last?: string;
};
export const initialFriends: FriendsState = {
  helped: {},
  restUntil: {},
  missed: [],
  quiet: false,
};

/** Read a save, dropping anything that no longer makes sense. */
export function readFriends(raw: string | null): FriendsState {
  let v: Partial<FriendsState>;
  try {
    v = raw ? JSON.parse(raw) : {};
  } catch {
    return initialFriends;
  }
  if (!v || typeof v !== "object") return initialFriends;
  const numbers = (o: unknown) =>
    Object.fromEntries(
      Object.entries(o && typeof o === "object" ? o : {}).filter(
        ([k, n]) => isFriend(k) && Number.isFinite(n) && (n as number) >= 0,
      ),
    );
  const e = v.errand;
  // The offer decides the reward, never the save.
  const offer = e && isFriend(e.who) && offersFrom(e.who).find((o) => o.kind === e.kind && o.target === e.target);
  return {
    errand:
      e && offer
        ? {
            ...offer,
            played: Number.isSafeInteger(e.played) ? e.played : undefined,
            owed: e.owed === true || undefined,
          }
        : undefined,
    helped: numbers(v.helped),
    restUntil: numbers(v.restUntil),
    missed: (Array.isArray(v.missed) ? v.missed : [])
      .filter((m) => m && isFriend(m.who) && Number.isFinite(m.at))
      .slice(0, 8),
    quiet: v.quiet === true,
    last: typeof v.last === "string" ? v.last : undefined,
  };
}

/** Everything a friend might ask for. */
export function offersFrom(who: FriendName): Errand[] {
  return [
    ...friends[who].games.map((target) => ({
      who,
      kind: "game" as const,
      target,
      reward: longGames.includes(target) ? 1000 : 500,
    })),
    ...venues.map(({ target, reward }) => ({ who, kind: "visit" as const, target, reward })),
    ...meetSpots.map(({ target, reward }) => ({ who, kind: "meet" as const, target, reward })),
  ];
}
/** Pick what to ask: a game, a visit or a meeting equally often, never the last one again
 * and never the place you are already in. */
export function pickErrand(state: FriendsState, who: FriendName, place: string, random = Math.random): Errand {
  const open = offersFrom(who).filter((o) => o.target !== state.last && o.target !== place);
  const kinds = (["game", "visit", "meet"] as const).filter((k) => open.some((o) => o.kind === k));
  const kind = kinds[Math.floor(random() * kinds.length)];
  const list = open.filter((o) => o.kind === kind);
  return list[Math.floor(random() * list.length)];
}
/** Someone who is free to call, or nobody. */
export function nextCaller(state: FriendsState, now: number, random = Math.random): FriendName | undefined {
  if (state.quiet || state.errand) return;
  const free = friendNames.filter((n) => (state.restUntil[n] ?? 0) <= now);
  return free[Math.floor(random() * free.length)];
}

const minutes = 60_000;
export const accept = (s: FriendsState, errand: Errand, stats: Record<string, typeof emptyStats>): FriendsState => ({
  ...s,
  last: errand.target,
  errand: { ...errand, ...(errand.kind === "game" && { played: (stats[errand.target] ?? emptyStats).solo }) },
});
/** Said no, or never picked up: they leave you alone for a while. */
export const decline = (s: FriendsState, who: FriendName, now: number): FriendsState => ({
  ...s,
  restUntil: { ...s.restUntil, [who]: now + 5 * minutes },
});
export const miss = (s: FriendsState, who: FriendName, now: number): FriendsState => ({
  ...decline(s, who, now),
  missed: [{ who, at: now }, ...s.missed].slice(0, 8),
});
export const giveUp = (s: FriendsState, now: number): FriendsState =>
  s.errand && !s.errand.owed ? { ...decline(s, s.errand.who, now), errand: undefined } : s;
/** Done, but not yet paid. */
export const finish = (s: FriendsState): FriendsState =>
  s.errand && !s.errand.owed ? { ...s, errand: { ...s.errand, owed: true } } : s;
/** The coins arrived. */
export function settle(s: FriendsState, now: number): FriendsState {
  if (!s.errand?.owed) return s;
  const { who } = s.errand;
  return {
    ...decline(s, who, now),
    errand: undefined,
    helped: { ...s.helped, [who]: (s.helped[who] ?? 0) + 1 },
  };
}
/** A game errand is done once one more solo game of that kind has been finished. */
export const playedIt = (e: Errand | undefined, stats: Record<string, typeof emptyStats>) =>
  !!e && e.kind === "game" && !e.owed && (stats[e.target] ?? emptyStats).solo > (e.played ?? 0);
export const visited = (e: Errand | undefined, place: string) =>
  !!e && e.kind === "visit" && !e.owed && e.target === place;

/** The errand in a few words, for the phone and the reminder on screen. */
export const errandText = (e: Errand) =>
  e.kind === "game" ? `Play ${gameNames[e.target]}` : e.kind === "visit" ? `Go to ${e.target}` : `Meet at ${e.target}`;

// ---------------------------------------------------------------------------
// What is said on a call.
export type Reply = { text: string; to: Step | "end" };
export type Step = "hello" | "ask" | "yes" | "no" | "busy" | "remind" | "other" | "resting";
export type Line = { say: string; replies: Reply[] };

/** The first thing said on a call you made yourself. */
export function openingStep(state: FriendsState, who: FriendName, now: number): Step {
  if (state.errand) return state.errand.who === who ? "remind" : "other";
  return (state.restUntil[who] ?? 0) > now ? "resting" : "hello";
}
/** Place names that would sound odd in a sentence. */
const plainPlaces = ["Kathmandu", "Showroom", "Jamal turn", "Under the skybridge"];
export function lineFor(step: Step, who: FriendName, errand: Errand, place: string, turn = 0): Line {
  const f = friends[who];
  const coins = `${errand.reward.toLocaleString("en-US")} coins`;
  switch (step) {
    case "hello":
      return {
        say: f.hello[turn % f.hello.length] + (plainPlaces.includes(place) ? "" : ` Is that ${place} behind you?`),
        replies: [
          { text: "All good!", to: "ask" },
          { text: "Can’t talk", to: "busy" },
        ],
      };
    case "ask": {
      const ask =
        errand.kind === "game"
          ? `Play a game of ${gameNames[errand.target]} with me?`
          : [...venues, ...meetSpots].find((v) => v.target === errand.target)!.ask;
      return {
        say: `${ask} I’ll give you ${coins}.`,
        replies: [
          { text: "I’m in!", to: "yes" },
          { text: "Not today", to: "no" },
        ],
      };
    }
    case "yes":
      return {
        say: errand.kind === "game" ? "Great! I’ll set up the game." : "Great! I’ll wait for you. Chito aau hai!",
        replies: [],
      };
    case "no":
      return { say: "No problem. Another day, then!", replies: [{ text: "Bye!", to: "end" }] };
    case "busy":
      return { say: "Okay, okay! I’ll call you later.", replies: [{ text: "Bye!", to: "end" }] };
    case "remind":
      return {
        say:
          errand.kind === "game"
            ? `Our ${gameNames[errand.target]} game is ready. Shall we play?`
            : `I’m still waiting at ${errand.target}. Where are you?`,
        replies: [],
      };
    case "other":
      return {
        say: `Aren’t you helping ${errand.who}? Finish that first, then call me!`,
        replies: [{ text: "Okay, bye!", to: "end" }],
      };
    case "resting":
      return {
        say: "I’m a little busy now. Call me again in a few minutes!",
        replies: [{ text: "Okay, bye!", to: "end" }],
      };
  }
}
/** What they say when the coins arrive. */
export const thanksFor = (e: Errand) =>
  (e.kind === "game" ? "Good game! " : e.kind === "meet" ? "You made it! " : "There you are! ") + friends[e.who].thanks;

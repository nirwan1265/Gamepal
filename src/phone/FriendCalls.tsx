// Calls from friends, in the upper left of every world: the incoming call, the video chat,
// the thank-you when they pay you, and a small reminder of what you promised. The world
// keeps running underneath, so you can walk while you talk.
import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { useWallet } from "../arcade/WalletProvider";
import { LiveModel, Portrait } from "../character/Stage";
import { tableCast } from "../character/tableCast";
import { useGameFeedback } from "../components/GameFeedback";
import { ErrandActions, PhoneButton, type Go } from "./ErrandActions";
import {
  errandText,
  friends,
  lineFor,
  nextCaller,
  openingStep,
  pickErrand,
  thanksFor,
  type Errand,
  type FriendName,
  type Step,
} from "./friends";
import { useFriends } from "./FriendsProvider";

const paper = "#fff9ed",
  gold = "#ffc552",
  mint = "#85f8cf";

/** Seconds spent in worlds before the next call. Shared, so moving between worlds does not reset it. */
const clock = { left: 45 + Math.random() * 30 };
const nextGap = () => 150 + Math.random() * 210;
const ringFor = 22;

export const personOf = (who: FriendName) => tableCast.find((p) => p.id === who)!;

type Call = { stage: "ring" | "dial" | "talk"; who: FriendName; errand: Errand; step: Step; turn: number };

export function FriendCalls({
  place,
  hold,
  go,
  dial,
  dialled,
  openFriends,
}: {
  place: string;
  /** Nobody calls while this is true (a menu is open or a game is on). */
  hold: boolean;
  go?: Go;
  /** Someone the player is calling from the phone. */
  dial?: FriendName;
  dialled: () => void;
  openFriends: () => void;
}) {
  const f = useFriends();
  const { wallet } = useWallet();
  const { cue } = useGameFeedback();
  const focused = useIsFocused();
  const inset = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [call, setCall] = useState<Call>();
  const { state, ready, thanks, enter } = f;
  // The latest values, for the timers below.
  const now = useRef({ f, hold, place, call, cue });
  now.current = { f, hold, place, call, cue };

  // Walking into the place where someone is waiting.
  useEffect(() => {
    if (focused && ready) enter(place);
  }, [focused, ready, place, enter]);

  // Count down to the next call, only while the player is free.
  useEffect(() => {
    if (!focused || !ready) return;
    const id = setInterval(() => {
      const { f, hold, place, call } = now.current;
      if (hold || call || f.thanks || f.state.errand || f.state.quiet) return;
      clock.left -= 1;
      if (clock.left > 0) return;
      clock.left = nextGap();
      const who = nextCaller(f.state, Date.now());
      if (who)
        setCall({ stage: "ring", who, errand: pickErrand(f.state, who, place), step: "hello", turn: Math.floor(Math.random() * 2) });
    }, 1000);
    return () => clearInterval(id);
  }, [focused, ready]);

  // Ring, then count it as missed. Leaving the world also misses the call.
  const ringing = call?.stage === "ring" ? call.who : undefined;
  useEffect(() => {
    if (!ringing) return;
    now.current.cue("ring");
    const sound = setInterval(() => now.current.cue("ring"), 2600);
    const end = setTimeout(() => {
      now.current.f.miss(ringing);
      setCall(undefined);
    }, ringFor * 1000);
    return () => {
      clearInterval(sound);
      clearTimeout(end);
    };
  }, [ringing]);
  useEffect(() => {
    if (focused || !now.current.call) return;
    if (now.current.call.stage === "ring") now.current.f.miss(now.current.call.who);
    setCall(undefined);
  }, [focused]);

  // Calls the player makes.
  useEffect(() => {
    if (!dial) return;
    dialled();
    const { f, place } = now.current;
    const step = openingStep(f.state, dial, Date.now());
    setCall({
      stage: "dial",
      who: dial,
      errand: f.state.errand ?? pickErrand(f.state, dial, place),
      step,
      turn: Math.floor(Math.random() * 2),
    });
  }, [dial, dialled]);
  const dialling = call?.stage === "dial";
  useEffect(() => {
    if (!dialling) return;
    now.current.cue("ring");
    const id = setTimeout(() => setCall((c) => c && { ...c, stage: "talk" }), 1900);
    return () => clearTimeout(id);
  }, [dialling]);

  if (!focused || !ready) return null;
  const spot = { left: inset.left + 10, top: inset.top + 68 };
  const end = () => setCall(undefined);

  if (call?.stage === "ring" || call?.stage === "dial") {
    const { who } = call;
    return (
      <View accessibilityLiveRegion="assertive" style={[s.window, s.incoming, spot]}>
        <Ringing who={who} />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={s.name}>{who}</Text>
          <Text style={s.small}>{call.stage === "ring" ? "Video call…" : "Calling…"}</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {call.stage === "ring" && (
              <PhoneButton tone="good" title="Answer" onPress={() => setCall({ ...call, stage: "talk" })} />
            )}
            <PhoneButton
              tone="bad"
              title={call.stage === "ring" ? "Decline" : "Cancel"}
              onPress={() => {
                if (call.stage === "ring") f.decline(who);
                end();
              }}
            />
          </View>
        </View>
      </View>
    );
  }

  if (call) {
    const { who, errand, step } = call;
    const line = lineFor(step, who, errand, place, call.turn);
    return (
      <VideoWindow key={who} who={who} say={line.say} style={spot} hangUp={end}>
        {line.replies.map((r) => (
          <PhoneButton
            key={r.text}
            tone={r.to === "yes" ? "good" : "plain"}
            title={r.text}
            onPress={() => {
              if (r.to === "end") return end();
              if (r.to === "yes") f.accept(errand);
              if (r.to === "no" || r.to === "busy") f.decline(who);
              setCall({ ...call, step: r.to });
            }}
          />
        ))}
        {(step === "yes" || step === "remind") && (
          <ErrandActions errand={errand} go={go} coins={wallet.coins} done={end}>
            <PhoneButton title="Later" onPress={end} />
          </ErrandActions>
        )}
      </VideoWindow>
    );
  }

  if (thanks)
    return (
      <VideoWindow key={"thanks" + thanks.who} who={thanks.who} say={thanksFor(thanks)} style={spot} hangUp={f.clearThanks}>
        <View style={s.coins}>
          <Text style={s.coinText}>+{thanks.reward.toLocaleString()} coins</Text>
        </View>
        <PhoneButton title="Bye!" onPress={f.clearThanks} />
      </VideoWindow>
    );

  if (state.errand && !state.errand.owed && !hold) {
    const e = state.errand;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${e.who}: ${errandText(e)} for ${e.reward} coins. Open the phone`}
        onPress={openFriends}
        style={({ pressed }) => [s.window, s.chip, spot, width < 764 && { top: spot.top + 42 }, pressed && { opacity: 0.8 }]}
      >
        <Image source={personOf(e.who).image} style={s.chipFace} />
        <View style={{ flexShrink: 1 }}>
          <Text numberOfLines={1} style={s.chipText}>
            {errandText(e)}
          </Text>
          <Text style={[s.small, { color: gold }]}>{e.reward.toLocaleString()} coins</Text>
        </View>
      </Pressable>
    );
  }
  return null;
}

/** The caller's picture inside a pulsing ring. */
function Ringing({ who }: { who: FriendName }) {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setBeat((b) => b + 1), 450);
    return () => clearInterval(id);
  }, []);
  return (
    <View style={[s.ringFace, { borderColor: beat % 2 ? mint : gold }]}>
      <Image source={personOf(who).image} style={{ width: 62, height: 62 }} />
    </View>
  );
}

/** The video chat: the friend in 3D, you in the corner, their words below and your replies. */
function VideoWindow({
  who,
  say,
  style,
  hangUp,
  children,
}: {
  who: FriendName;
  say: string;
  style: { left: number; top: number };
  hangUp: () => void;
  children?: React.ReactNode;
}) {
  const { height } = useWindowDimensions();
  const [shown, setShown] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const spin = useRef(-0.12);
  const talking = useRef(true);
  talking.current = shown < say.length;
  useEffect(() => {
    setShown(0);
    const start = Date.now();
    // Timed, not counted, so that speech keeps its pace on a slow phone.
    const id = setInterval(() => {
      const n = Math.min(say.length, Math.floor((Date.now() - start) / 24));
      setShown(n);
      if (n === say.length) clearInterval(id);
    }, 60);
    return () => clearInterval(id);
  }, [say]);
  useEffect(() => {
    const start = Date.now();
    const clock = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    // They look around a little, and more while they speak.
    const sway = setInterval(() => {
      const t = (Date.now() - start) / 1000;
      spin.current = -0.12 + (talking.current ? 0.13 * Math.sin(t * 3.1) + 0.05 * Math.sin(t * 7.3) : 0.06 * Math.sin(t * 0.9));
    }, 50);
    return () => {
      clearInterval(clock);
      clearInterval(sway);
    };
  }, []);
  return (
    <View style={[s.window, s.video, style]}>
      <View style={[s.picture, { height: Math.min(148, Math.max(96, height * 0.31)) }]}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 100 60" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="room" cx="50%" cy="40%" rx="75%" ry="75%">
              <Stop offset="0" stopColor="#ffe9c4" />
              <Stop offset=".45" stopColor={friends[who].backdrop} />
              <Stop offset="1" stopColor="#1d1a3c" />
            </RadialGradient>
          </Defs>
          <Rect width="100" height="60" fill="url(#room)" />
          <Path d="M0 50H100V60H0Z" fill="#0004" />
        </Svg>
        <LiveModel look={personOf(who).look} focus="Face" spin={spin} />
        <View style={s.tag}>
          <View style={s.live} />
          <Text style={s.small}>
            {who} · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </Text>
        </View>
        <View accessibilityLabel="You" style={s.self}>
          <Portrait still />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hang up"
          hitSlop={6}
          onPress={hangUp}
          style={({ pressed }) => [s.hang, pressed && { opacity: 0.7 }]}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Path d="M2 14Q12 5 22 14L20 18L15 16V13Q12 12 9 13V16L4 18Z" fill={paper} />
          </Svg>
        </Pressable>
      </View>
      <Text accessibilityLiveRegion="polite" accessibilityLabel={say} style={s.say}>
        {say.slice(0, shown)}
        {/* Keep the full height from the start, so the buttons do not jump. */}
        <Text style={{ opacity: 0 }}>{say.slice(shown)}</Text>
      </Text>
      <View style={s.replies}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  window: {
    position: "absolute",
    zIndex: 20,
    backgroundColor: "#191838f5",
    borderWidth: 2,
    borderColor: "#988bd6",
    borderRadius: 18,
    boxShadow: "0px 5px 14px #0008",
  },
  incoming: { width: 292, flexDirection: "row", gap: 10, padding: 10, alignItems: "center" },
  ringFace: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#38316c",
  },
  name: { fontFamily: "Lilita", color: paper, fontSize: 19 },
  small: { color: paper, fontSize: 12, fontWeight: "700" },
  video: { width: 292, padding: 7, gap: 7 },
  picture: { borderRadius: 12, overflow: "hidden", backgroundColor: "#1d1a3c" },
  tag: {
    position: "absolute",
    top: 6,
    left: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#0008",
    borderRadius: 9,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  live: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#5ff0a5" },
  self: {
    position: "absolute",
    right: 6,
    top: 6,
    width: 46,
    height: 54,
    borderRadius: 9,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: paper,
    backgroundColor: "#474db7",
  },
  hang: {
    position: "absolute",
    right: 6,
    bottom: 6,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#d93f56",
    alignItems: "center",
    justifyContent: "center",
  },
  say: { color: paper, fontSize: 15, lineHeight: 20, fontWeight: "600", paddingHorizontal: 5 },
  replies: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  coins: {
    minHeight: 44,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: gold,
    justifyContent: "center",
    flexGrow: 1,
    alignItems: "center",
  },
  coinText: { color: "#15142c", fontWeight: "900", fontSize: 16 },
  chip: { flexDirection: "row", alignItems: "center", gap: 7, padding: 4, paddingRight: 11, maxWidth: 250, minHeight: 46 },
  chipFace: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#38316c" },
  chipText: { color: paper, fontWeight: "800", fontSize: 13 },
});
